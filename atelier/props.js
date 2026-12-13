// Diegetic tactile room props for SUMiRE's winter attic (zero generic <dialog> drawers).
(function () {
  const PROP_KEYS = new Set(['music', 'note', 'guest', 'desktop', 'work', 'menu'])

  const SPOT_SELECTORS = {
    music: '[aria-label="留声机"]',
    note: '[aria-label="纸片"]',
    guest: '[aria-label="纸片"]',
    desktop: '[aria-label="打开电脑"]',
    work: '[aria-label="最近在做"]',
    menu: '#menu'
  }

  const REST_POSE = {
    music: { rx: '2deg', rz: '0deg', tilt: 1.4 },
    note: { rx: '4deg', rz: '-1.8deg', tilt: 4.5 },
    guest: { rx: '1.8deg', rz: '-0.4deg', tilt: 0 },
    desktop: { rx: '1.5deg', rz: '0deg', tilt: 1.2 },
    work: { rx: '2.5deg', rz: '1.3deg', tilt: 3.6 },
    menu: { rx: '1.5deg', rz: '0.5deg', tilt: 2.4 }
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function isCoarsePointer() {
    return window.matchMedia('(pointer: coarse)').matches
  }

  function normalizeRect(rect) {
    if (!rect || typeof rect.left !== 'number' || typeof rect.width !== 'number') return null
    if (rect.width === 0 && rect.height === 0 && rect.left === 0 && rect.top === 0) return null
    return rect
  }

  function fallbackRect(key) {
    const sel = SPOT_SELECTORS[key]
    const el = sel ? document.querySelector(sel) : null
    return el ? normalizeRect(el.getBoundingClientRect()) : null
  }

  window.createDiegeticProps = function ({
    player,
    recordsCount,
    onSoundChange,
    onNavigate,
    onClose
  } = {}) {
    let activeKey = null
    let closing = false
    let closeTimer = null
    let armBreatheTimer = null
    let armBreathing = false
    let rafId = null
    let lastTick = 0
    let discAngle = 0
    let discOmega = 0
    let currentOrigin = null

    const TARGET_OMEGA = 200 // 33⅓ RPM

    const stage = document.createElement('div')
    stage.id = 'prop-stage'
    stage.className = 'prop-stage'
    stage.hidden = true
    stage.setAttribute('aria-hidden', 'true')
    stage.innerHTML =
      '<div class="prop-backdrop" data-dismiss="backdrop"></div>' +
      '<div class="prop-mover" role="region" aria-live="polite"></div>'
    document.body.appendChild(stage)

    const backdrop = stage.querySelector('.prop-backdrop')
    const mover = stage.querySelector('.prop-mover')

    function isPlaying() {
      return Boolean(player && typeof player.playing === 'function' && player.playing())
    }

    function getRecordsCount() {
      const n = Number(recordsCount ?? (window.library && window.library.length) ?? 1)
      return Number.isFinite(n) && n > 0 ? n : 1
    }

    function applyOriginVars(key, rect) {
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      const r = normalizeRect(rect) || fallbackRect(key)
      currentOrigin = r

      const ox = r ? r.left + r.width * 0.5 : vw * 0.5
      const oy = r ? r.top + r.height * 0.5 : vh * 0.64

      const isMenuDesktop = key === 'menu' && vw > 660
      const anchorX = isMenuDesktop ? vw - 208 : vw * 0.5
      const anchorY = isMenuDesktop ? Math.min(vh * 0.44, 270) : vh * 0.5

      const dx = Math.round(ox - anchorX)
      const dy = Math.round(oy - anchorY)
      const pose = REST_POSE[key] || { rx: '0deg', rz: '0deg', tilt: 0 }

      stage.style.setProperty('--ox', ((ox / vw) * 100).toFixed(1) + '%')
      stage.style.setProperty('--oy', ((oy / vh) * 100).toFixed(1) + '%')
      mover.style.setProperty('--from-x', dx + 'px')
      mover.style.setProperty('--from-y', dy + 'px')
      mover.style.setProperty('--from-scale', key === 'menu' ? '0.42' : '0.32')
      mover.style.setProperty('--from-rx', key === 'note' ? '22deg' : '12deg')
      mover.style.setProperty('--from-rz', key === 'note' ? '-7deg' : '-2deg')
      mover.style.setProperty('--rest-rx', pose.rx)
      mover.style.setProperty('--rest-rz', pose.rz)
      mover.style.setProperty('--tilt-x', '0deg')
      mover.style.setProperty('--tilt-y', '0deg')
      mover.classList.toggle('prop-mover--menu', key === 'menu')
    }

    // ========================================================================
    // Turntable angular inertia & tonearm physics
    // ========================================================================
    function stopTurntableLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
      lastTick = 0
    }

    function stepTurntable(now) {
      rafId = null
      if (activeKey !== 'music' || closing) {
        lastTick = 0
        return
      }
      const disc = mover.querySelector('.gramo-disc')
      const arm = mover.querySelector('.gramo-arm')
      if (!disc) return

      const dt = lastTick ? Math.min(0.064, (now - lastTick) / 1000) : 0.016
      lastTick = now

      const playing = isPlaying()
      const reduce = prefersReducedMotion()

      if (reduce) {
        discOmega = 0
      } else {
        const target = playing ? TARGET_OMEGA : 0
        const tau = playing ? 0.54 : 1.18
        discOmega += (target - discOmega) * (1 - Math.exp(-dt / tau))
        if (!playing && discOmega < 0.35) discOmega = 0
        discAngle = (discAngle + discOmega * dt) % 360
        disc.style.transform = 'rotate(' + discAngle.toFixed(2) + 'deg)'
      }

      if (arm && playing && armBreathing && !reduce) {
        const breathe = 26 + player.progress()*15 + Math.sin(now * 0.0023) * 0.36
        arm.style.transform = 'rotate(' + breathe.toFixed(2) + 'deg)'
      }

      if ((playing || discOmega > 0.35) && !reduce) {
        rafId = requestAnimationFrame(stepTurntable)
      } else {
        lastTick = 0
      }
    }

    function ensureTurntableLoop() {
      if (activeKey !== 'music' || closing || prefersReducedMotion()) return
      if (!rafId && (isPlaying() || discOmega > 0.35)) {
        rafId = requestAnimationFrame(stepTurntable)
      }
    }

    function updateClock() {
      if(activeKey!=='music')return
      const clock=mover.querySelector('.groove-time')
      if(!clock)return
      const [elapsed,duration]=player.clock()
      const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
      clock.textContent=Number.isFinite(duration)?fmt(elapsed)+' / '+fmt(Math.round(duration)):'33⅓ RPM'
    }
    player.onClock(updateClock)

    function syncSound() {
      const playing = isPlaying()
      if (playing && activeKey !== 'music') {
        discOmega = TARGET_OMEGA
      } else if (!playing && activeKey !== 'music') {
        discOmega = 0
      }

      if (activeKey !== 'music') return
      updateClock()

      const deck = mover.querySelector('.gramo-deck')
      const toggle = mover.querySelector('#toggle')
      const arm = mover.querySelector('.gramo-arm')
      const song = player.current()
      mover.querySelector('.gramo-plate-title').textContent = song?.title || '等待第一张唱片'
      mover.querySelector('.gramo-label-bottom').textContent = song?.title || 'SUMiRE'
      mover.querySelector('.gramo-plate-kicker').textContent = song?.artist || 'WINTER ATTIC'
      mover.querySelector('.gramo-caption').textContent = player.message() ||
        (song ? '轻触唱片或拨动唱臂' : '可以在右边留下你的推荐。')
      mover.querySelectorAll('[data-track]').forEach((btn,i)=>{
        btn.setAttribute('aria-pressed',String(player.tracks[i]===song))
      })
      mover.querySelectorAll('[data-gramo-toggle]').forEach(btn=>btn.disabled=!song)

      if (deck) deck.classList.toggle('is-playing', playing)
      if (toggle) {
        toggle.disabled=!song
        toggle.textContent = playing ? 'Ⅱ　暂停' : player.status()==='loading'?'取消':'▶　播放'
        toggle.setAttribute('aria-pressed', String(playing))
      }

      clearTimeout(armBreatheTimer)
      if (arm) {
        armBreathing = false
        arm.classList.remove('is-breathing')
        arm.style.transform = playing ? 'rotate(26deg)' : 'rotate(4deg)'
        if (playing && !prefersReducedMotion()) {
          armBreatheTimer = setTimeout(() => {
            if (activeKey === 'music' && isPlaying() && arm.isConnected) {
              armBreathing = true
              arm.classList.add('is-breathing')
              ensureTurntableLoop()
            }
          }, 630)
        }
      }

      ensureTurntableLoop()
    }

    // ========================================================================
    // Render templates for the 6 diegetic props
    // ========================================================================
    function renderMusic() {
      mover.setAttribute('aria-label', '留声机')
      mover.innerHTML =
        '<div class="gramo-deck">' +
          '<div class="gramo-inlay"></div>' +
          '<button type="button" class="prop-dismiss prop-dismiss--brass" data-dismiss="close" aria-label="放回">× 放回</button>' +
          '<div class="gramo-plate">' +
            '<div class="gramo-plate-kicker">SIDE A &nbsp;·&nbsp; 01</div>' +
            '<div class="gramo-plate-title"></div>' +
          '</div>' +
          '<div class="gramo-well-wrap">' +
            '<div class="gramo-well">' +
              '<button type="button" class="gramo-platter" data-gramo-toggle aria-label="轻触唱片落针或抬针">' +
                '<div class="gramo-disc" style="transform:rotate(' + discAngle.toFixed(2) + 'deg)">' +
                  '<div class="gramo-label">' +
                    '<span class="gramo-label-top">SUMiRE<br>WINTER ATTIC</span>' +
                    '<span class="gramo-label-bottom"></span>' +
                  '</div>' +
                '</div>' +
                '<div class="gramo-sheen"></div>' +
              '</button>' +
              '<div class="gramo-rest"></div>' +
              '<div class="gramo-arm">' +
                '<button type="button" class="gramo-arm-hit" data-gramo-toggle aria-label="拨动黄铜唱臂"></button>' +
                '<svg class="gramo-arm-svg" viewBox="-48 -38 96 236" aria-hidden="true">' +
                  '<defs>' +
                    '<linearGradient id="brassTube" x1="0" y1="0" x2="1" y2="0">' +
                      '<stop offset="0%" stop-color="#8b632c"/>' +
                      '<stop offset="38%" stop-color="#f5dca8"/>' +
                      '<stop offset="72%" stop-color="#c3924c"/>' +
                      '<stop offset="100%" stop-color="#5d4019"/>' +
                    '</linearGradient>' +
                    '<radialGradient id="brassGimbal" cx="36%" cy="32%" r="68%">' +
                      '<stop offset="0%" stop-color="#fae4b8"/>' +
                      '<stop offset="55%" stop-color="#bf8f49"/>' +
                      '<stop offset="100%" stop-color="#4e3413"/>' +
                    '</radialGradient>' +
                  '</defs>' +
                  /* Counterweight stub behind pivot */
                  '<rect x="-7" y="-33" width="14" height="20" rx="3" fill="url(#brassTube)" stroke="#3d280e" stroke-width="0.8"/>' +
                  /* Gimbal base & pivot housing */
                  '<circle cx="0" cy="0" r="22" fill="#1b120c" stroke="#9e743b" stroke-width="1.5"/>' +
                  '<circle cx="0" cy="0" r="15" fill="url(#brassGimbal)"/>' +
                  '<circle cx="0" cy="0" r="5" fill="#3a2510"/>' +
                  /* Curved tubular brass arm */
                  '<path d="M 0 10 L 0 116 Q 0 140 -6 154" fill="none" stroke="url(#brassTube)" stroke-width="5.5" stroke-linecap="round"/>' +
                  /* Headshell & stylus cartridge */
                  '<g transform="translate(-6, 154) rotate(18)">' +
                    '<rect x="-6.5" y="0" width="13" height="24" rx="2.5" fill="url(#brassTube)" stroke="#3d280e" stroke-width="0.9"/>' +
                    '<path d="M 6.5 8 Q 14 8 16 14" fill="none" stroke="#f3d69e" stroke-width="1.8" stroke-linecap="round"/>' +
                    '<circle cx="0" cy="21" r="1.8" fill="#2b1b0c"/>' +
                  '</g>' +
                '</svg>' +
              '</div>' +
              '<div class="gramo-pilot"><i></i><span class="groove-time">33⅓ RPM</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="gramo-controls">' +
            '<button type="button" class="gramo-toggle" id="toggle">▶　播放</button>' +
            '<label class="gramo-fader" for="volume">' +
              '<span class="gramo-fader-head"><span>VOLUME</span><span>音量</span></span>' +
              '<span class="gramo-fader-slot">' +
                '<input type="range" min="0" max="1" step="0.01" id="volume" aria-label="音量">' +
              '</span>' +
            '</label>' +
          '</div>' +
          '<p class="gramo-caption"></p>' +
        '</div>'+
        '<aside class="crate"><small>SUMiRE　 /　 RECORDS</small><h2>阁楼藏片</h2>'+
        '<div class="sleeves"></div>'+
        '<label><input type="checkbox" id="autoPlay"> 下次来访时自动播放</label>'+
        '<details><summary>给阁楼推荐一首歌　↗</summary>'+
        '<form><input name="song" required maxlength="80" placeholder="曲名" aria-label="曲名">'+
        '<input name="artist" required maxlength="80" placeholder="音乐人" aria-label="音乐人">'+
        '<textarea name="reason" maxlength="240" placeholder="适合在什么时候听？" aria-label="推荐理由"></textarea>'+
        '<p>将前往 GitHub 确认公开提交。请勿填写私人信息或上传音频。由SUMiRE鉴赏后决定是否收录。</p>'+
        '<button>去 GitHub 确认</button></form></details></aside>'

      mover.classList.add('prop-mover--music')
      const rack=mover.querySelector('.sleeves')
      if(!player.tracks.length)rack.textContent='暂时空着'
      player.tracks.forEach((song,i)=>{
        const btn=document.createElement('button')
        btn.dataset.track=i
        const num=document.createElement('i')
        num.textContent=String(i+1).padStart(2,'0')
        const name=document.createElement('span')
        name.textContent=song.title
        const line=document.createElement('small')
        line.textContent=song.artist
        name.append(line)
        btn.append(num,name)
        btn.onclick=()=>player.select(song)
        rack.append(btn)
      })
      const auto=mover.querySelector('#autoPlay')
      auto.checked=player.auto()
      auto.disabled=!player.current()
      auto.onchange=()=>player.setAuto(auto.checked)
      mover.querySelector('form').onsubmit=e=>{
        e.preventDefault()
        const data=new FormData(e.target)
        const url=new URL('https://github.com/SUMiRE233/SUMiRE233.github.io/issues/new')
        url.searchParams.set('title','[荐歌] '+data.get('artist')+' · '+data.get('song'))
        url.searchParams.set('body','希望加入阁楼的曲目\n\n'+data.get('song')+' / '+data.get('artist')+'\n\n'+data.get('reason'))
        window.open(url.href,'_blank','noopener,noreferrer')
      }

      const vol = mover.querySelector('#volume')
      if (vol && player && typeof player.volume === 'function') {
        vol.value = player.volume()
        vol.oninput = e => {
          if (player && typeof player.adjust === 'function') {
            player.adjust(Number(e.target.value))
          }
        }
      }

      const handleToggle = () => player.toggle()

      const toggleBtn = mover.querySelector('#toggle')
      if (toggleBtn) toggleBtn.onclick = handleToggle
      mover.querySelectorAll('[data-gramo-toggle]').forEach(el => {
        el.onclick = handleToggle
      })

      if (isPlaying()) discOmega = Math.max(discOmega, TARGET_OMEGA * 0.85)
      syncSound()
    }

    function renderNote() {
      mover.setAttribute('aria-label', '夹在书里的话')
      mover.innerHTML =
        '<div class="note-slip-wrap">' +
          '<div class="note-slip">' +
            '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="放回">× 放回</button>' +
            '<div class="note-kicker">A LOOSE PAGE &nbsp;·&nbsp; 01</div>' +
            '<h2 class="note-title">夹在书里的话</h2>' +
            '<blockquote class="note-quote">「既然访客选择来到我的博客寻找我的经历，那么我就应该不在场」</blockquote>' +
            '<p class="note-sign">—— SUMiRE</p>' +
            '<div class="note-footer">' +
              '<button type="button" class="note-corner-btn" data-go="guest">翻开旅人留言簿 <span>→</span></button>' +
            '</div>' +
          '</div>' +
        '</div>'
    }

    function renderGuest() {
      mover.setAttribute('aria-label', '旅人留言簿')
      mover.innerHTML =
        '<div class="sketch-book">' +
          '<div class="sketch-stitches" aria-hidden="true"></div>' +
          '<div class="sketch-pencil" aria-hidden="true"></div>' +
          '<div class="sketch-sheet">' +
            '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="合上留言簿">× 合上</button>' +
            '<div class="sketch-head">' +
              '<div>' +
                '<div class="sketch-kicker">GUEST BOOK &nbsp;·&nbsp; 本机留存</div>' +
                '<h2 class="sketch-title">旅人留言簿</h2>' +
              '</div>' +
            '</div>' +
            '<p class="sketch-note">用笔或手指留下一笔。只保存在此浏览器，不会对外发送。</p>' +
            '<div class="sketch-canvas-wrap">' +
              '<canvas width="640" height="390" id="leaf"></canvas>' +
              '<div class="sketch-stamp-fx" aria-hidden="true"></div>' +
            '</div>' +
            '<div class="sketch-actions">' +
              '<button type="button" class="sketch-btn" id="wipe">重画</button>' +
              '<button type="button" class="sketch-btn sketch-btn--violet" id="stamp">盖一朵堇花</button>' +
              '<button type="button" class="sketch-btn sketch-btn--save" id="save">保存这一页</button>' +
            '</div>' +
            '<p id="saved" role="status"></p>' +
          '</div>' +
        '</div>'

      const leaf = mover.querySelector('#leaf')
      const sheet = mover.querySelector('.sketch-sheet')
      const stampFx = mover.querySelector('.sketch-stamp-fx')
      const saved = mover.querySelector('#saved')
      const c = leaf.getContext('2d')
      const img = new Image()

      try {
        img.onload = () => c.drawImage(img, 0, 0)
        const url = localStorage.getItem('attic.sketch')
        if (url) img.src = url
      } catch {}

      c.lineWidth = 3
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.strokeStyle = '#4d3931'

      function point(e) {
        const r = leaf.getBoundingClientRect()
        return [
          (e.clientX - r.left) * (640 / Math.max(1, r.width)),
          (e.clientY - r.top) * (390 / Math.max(1, r.height))
        ]
      }

      leaf.onpointerdown = e => {
        leaf.setPointerCapture(e.pointerId)
        c.beginPath()
        c.moveTo(...point(e))
      }

      leaf.onpointermove = e => {
        if (leaf.hasPointerCapture(e.pointerId)) {
          c.lineTo(...point(e))
          c.stroke()
        }
      }

      mover.querySelector('#stamp').onclick = () => {
        c.save()
        c.translate(568, 325)
        c.fillStyle = '#785487'
        for (let i = 0; i < 5; i++) {
          c.rotate(Math.PI * 0.4)
          c.beginPath()
          c.ellipse(0, 20, 15, 21, 0, 0, 7)
          c.fill()
        }
        c.fillStyle = '#f2c35a'
        c.beginPath()
        c.arc(0, 0, 8, 0, 7)
        c.fill()
        c.restore()

        if (!prefersReducedMotion()) {
          sheet.classList.add('is-stamping')
          setTimeout(() => sheet.classList.remove('is-stamping'), 170)
          stampFx.classList.remove('is-active')
          void stampFx.offsetWidth
          stampFx.classList.add('is-active')
        }
      }

      mover.querySelector('#wipe').onclick = () => {
        c.clearRect(0, 0, 640, 390)
        saved.textContent = '保存后覆盖旧画。'
      }

      mover.querySelector('#save').onclick = () => {
        try {
          localStorage.setItem('attic.sketch', leaf.toDataURL())
          saved.textContent = '已保存在本机。'
        } catch {
          saved.textContent = '此浏览器无法保存。'
        }
      }
    }

    function renderDesktop() {
      const firstIdx = getRecordsCount() - 1
      mover.setAttribute('aria-label', '旧站博物馆')
      mover.innerHTML =
        '<div class="laptop-prop">' +
          '<div class="laptop-lid">' +
            '<div class="laptop-cam" aria-hidden="true"></div>' +
            '<div class="laptop-screen">' +
              '<button type="button" class="prop-dismiss prop-dismiss--brass" data-dismiss="close" aria-label="合上屏幕">× 合上</button>' +
              '<div class="laptop-menubar">' +
                '<span>BOOKMARKS &nbsp;/&nbsp; 2024.08.31</span>' +
                '<span>ATTIC OS</span>' +
              '</div>' +
              '<div class="laptop-window">' +
                '<div class="laptop-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
                '<h2 class="laptop-title">旧站博物馆</h2>' +
                '<p class="laptop-desc">这台电脑的收藏夹里，还留着以前的博客。</p>' +
                '<a class="laptop-bookmark" target="_blank" rel="noopener" href="museum.html">' +
                  '<span>Blog of SUMiRE - trashbin</span><em>↗</em>' +
                '</a>' +
                '<button type="button" class="laptop-row" data-go="post' + firstIdx + '">' +
                  '<span>第一篇 · Hello World</span><em>→</em>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="laptop-lip" aria-hidden="true"></div>' +
        '</div>'
    }

    function renderWork() {
      mover.setAttribute('aria-label', '最近在做')
      mover.innerHTML =
        '<div class="luggage-wrap">' +
          '<svg class="luggage-twine" viewBox="0 0 120 68" aria-hidden="true">' +
            '<path d="M 60 53 C 34 40, 26 8, 56 6 C 84 4, 86 36, 60 53" fill="none" stroke="#c7a374" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 0"/>' +
            '<path d="M 60 53 C 34 40, 26 8, 56 6 C 84 4, 86 36, 60 53" fill="none" stroke="#7d5934" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>' +
          '</svg>' +
          '<div class="luggage-tag">' +
            '<div class="luggage-grommet" aria-hidden="true"></div>' +
            '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="放回">× 放回</button>' +
            '<span class="luggage-stamp">WORK IN PROGRESS · 01</span>' +
            '<h2 class="luggage-title">给博客换间屋子</h2>' +
            '<p>这间阁楼正在施工。先把旧文搬上书架，再让屋里多一些值得停下来的细节。</p>' +
            '<p>下一处想去的地方，是盛夏的海边车站。</p>' +
            '<div class="luggage-stub">' +
              '<button type="button" class="luggage-action" data-go="desktop">' +
                '<span>去看看它从前的样子</span><em>→</em>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
    }

    function renderMenu() {
      const items = [
        ['最新一篇', 'latest'],
        ['文章与搜索', 'books'],
        ['随机翻阅', 'random'],
        ['留声机', 'music'],
        ['浏览旧站', 'desktop'],
        ['访客留言簿', 'guest'],
        ['寻找房间里的入口', 'discover']
      ]
      mover.setAttribute('aria-label', '阁楼导览卡')
      mover.innerHTML =
        '<div class="index-card">' +
          '<div class="index-clip" aria-hidden="true"></div>' +
          '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="收起导览卡">× 收起</button>' +
          '<div class="index-kicker">SUMiRE &nbsp;·&nbsp; WINTER</div>' +
          '<h2 class="index-title">阁楼导览卡</h2>' +
          '<div class="index-list">' +
            items.map(([label, action], i) =>
              '<button type="button" class="index-row" data-go="' + action + '">' +
                '<span class="index-num">0' + (i + 1) + '</span>' +
                '<span class="index-label">' + label + '</span>' +
                '<em class="index-arrow">↗</em>' +
              '</button>'
            ).join('') +
          '</div>' +
          '<p class="index-tips">滚轮缩放，拖动近看。按 / 搜索，Esc 返回。点击左上角签名回到全景。</p>' +
        '</div>'
    }

    const RENDERERS = {
      music: renderMusic,
      note: renderNote,
      guest: renderGuest,
      desktop: renderDesktop,
      work: renderWork,
      menu: renderMenu
    }

    // ========================================================================
    // Open / Close Choreography & Event Delegation
    // ========================================================================
    function open(key, { originRect } = {}) {
      const render = RENDERERS[key]
      if (!render) return

      clearTimeout(closeTimer)
      clearTimeout(armBreatheTimer)
      stopTurntableLoop()

      const wasOpen = activeKey !== null && !closing
      activeKey = key
      closing = false

      applyOriginVars(key, originRect)
      mover.classList.remove('prop-mover--music')
      render()

      stage.hidden = false
      stage.setAttribute('aria-hidden', 'false')
      stage.classList.remove('is-closing')

      if (prefersReducedMotion()) {
        stage.classList.add('is-open')
      } else if (wasOpen) {
        // Crisp cross-prop flip when navigating directly e.g. note -> guest or menu -> guest
        stage.classList.remove('is-open')
        void mover.offsetWidth
        stage.classList.add('is-open')
      } else {
        stage.classList.remove('is-open')
        void mover.offsetWidth
        requestAnimationFrame(() => {
          if (activeKey === key && !closing) {
            stage.classList.add('is-open')
          }
        })
      }
    }

    function finishClose(notify) {
      clearTimeout(closeTimer)
      closeTimer = null
      closing = false
      activeKey = null
      stage.classList.remove('is-open', 'is-closing')
      stage.hidden = true
      stage.setAttribute('aria-hidden', 'true')
      mover.innerHTML = ''
      if (notify && typeof onClose === 'function') onClose()
    }

    function close() {
      if (!activeKey || closing) return
      clearTimeout(closeTimer)
      clearTimeout(armBreatheTimer)
      stopTurntableLoop()

      const prevKey = activeKey
      activeKey = null
      closing = true

      // Refresh origin rect in case viewport/stage shifted while open
      if (!currentOrigin) applyOriginVars(prevKey, null)

      if (prefersReducedMotion()) {
        finishClose(true)
        return
      }

      stage.classList.remove('is-open')
      stage.classList.add('is-closing')
      closeTimer = setTimeout(() => finishClose(true), 255)
    }

    function isOpen() {
      return activeKey !== null && !closing
    }

    // Backdrop & dismiss clicks
    backdrop.addEventListener('click', () => close())

    mover.addEventListener('click', e => {
      const dismissBtn = e.target.closest('[data-dismiss]')
      if (dismissBtn) {
        close()
        return
      }
      const goBtn = e.target.closest('[data-go]')
      if (goBtn) {
        const action = goBtn.dataset.go
        if (!action) return
        if (!PROP_KEYS.has(action)) {
          close()
        }
        if (typeof onNavigate === 'function') {
          onNavigate(action)
        } else if (PROP_KEYS.has(action)) {
          open(action)
        }
      }
    })

    // Subtle 3D cursor tilt parallax on floating paper/tag cards
    mover.addEventListener('pointermove', e => {
      if (!activeKey || closing || prefersReducedMotion() || isCoarsePointer()) return
      const pose = REST_POSE[activeKey]
      if (!pose || !pose.tilt) return
      const r = mover.getBoundingClientRect()
      if (!r.width || !r.height) return
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2
      mover.style.setProperty('--tilt-x', (-ny * pose.tilt).toFixed(2) + 'deg')
      mover.style.setProperty('--tilt-y', (nx * pose.tilt).toFixed(2) + 'deg')
    })

    mover.addEventListener('pointerleave', () => {
      mover.style.setProperty('--tilt-x', '0deg')
      mover.style.setProperty('--tilt-y', '0deg')
    })

    // Capture Escape while a prop is open so room zoom does not reset simultaneously
    document.addEventListener(
      'keydown',
      e => {
        if (e.key === 'Escape' && isOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const reader = document.getElementById('reader')
          if (reader && reader.open) return
          e.preventDefault()
          e.stopPropagation()
          close()
        }
      },
      true
    )

    return {
      open,
      close,
      isOpen,
      syncSound
    }
  }
})()
