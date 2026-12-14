// Diegetic tactile room props for SUMiRE's winter attic (zero generic <dialog> drawers).
(function () {
  const PROP_KEYS = new Set(['music', 'note', 'guest', 'desktop', 'work', 'whispers', 'menu'])

  const SPOT_SELECTORS = {
    music: '[aria-label="留声机"]',
    note: '[aria-label="纸片"]',
    guest: '[aria-label="纸片"]',
    desktop: '[aria-label="打开电脑"]',
    work: '[aria-label="最近在做"]',
    whispers: '[aria-label="墙上便签"]',
    menu: '#menu'
  }

  const REST_POSE = {
    music: { rx: '2deg', rz: '0deg', tilt: 1.4 },
    note: { rx: '4deg', rz: '-1.8deg', tilt: 4.5 },
    guest: { rx: '0deg', rz: '0deg', tilt: 0 },
    desktop: { rx: '1.5deg', rz: '0deg', tilt: 1.2 },
    work: { rx: '2.5deg', rz: '1.3deg', tilt: 3.6 },
    whispers: { rx: '2.5deg', rz: '-1deg', tilt: 3.2 },
    menu: { rx: '1.5deg', rz: '0.5deg', tilt: 2.4 }
  }

  const WHISPER_PAPERS = ['cream', 'violet', 'polaroid', 'kraft']

  const GUESTBOOK_API = 'https://attic-guestbook.sumire233.workers.dev/api/pages'
  const SKETCH_LEGACY_KEY = 'attic.sketch'
  const SKETCH_DRAFT_KEY = 'attic.sketch.v1'
  const MAX_DRAFT_STROKES = 138
  const MAX_DRAFT_POINTS = 2500 // 32 KiB request limit, including half-pixel coordinates
  const MAX_DRAFT_STAMPS = 8
  const STAMP_SPOTS = [
    [568, 325],
    [512, 338],
    [576, 268],
    [458, 334],
    [530, 286],
    [76, 332],
    [130, 342],
    [86, 276]
  ]

  function escapeHTML(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function formatWhisperText(raw) {
    const safe = escapeHTML(raw).trim()
    if (!safe) return ''
    return safe
      .split(/\n{2,}/)
      .map(para => '<p>' + para.replace(/\n/g, '<br>') + '</p>')
      .join('')
  }

  function pad2(n) {
    return String(n).padStart(2, '0')
  }

  function clampRoundHalf(val, max) {
    const n = Number(val)
    if (!Number.isFinite(n)) return 0
    return Math.round(Math.max(0, Math.min(max, n)) * 2) / 2
  }

  function formatLeafDate(raw) {
    if (!raw) return ''
    const d = new Date(raw)
    if (!Number.isNaN(d.getTime())) {
      return (
        d.getFullYear() +
        '.' +
        pad2(d.getMonth() + 1) +
        '.' +
        pad2(d.getDate()) +
        ' ' +
        pad2(d.getHours()) +
        ':' +
        pad2(d.getMinutes())
      )
    }
    return String(raw).slice(0, 16).replace('T', ' ').replace(/-/g, '.')
  }

  function setupInkStyle(ctx) {
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#4d3931'
  }

  function drawVioletStamp(ctx, x, y, scale = 1) {
    ctx.save()
    ctx.translate(x, y)
    if (scale !== 1) ctx.scale(scale, scale)
    ctx.fillStyle = '#785487'
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * 0.4)
      ctx.beginPath()
      ctx.ellipse(0, 20, 15, 21, 0, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = '#f2c35a'
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, 7)
    ctx.fill()
    ctx.restore()
  }

  function drawFullStroke(ctx, stroke) {
    if (!Array.isArray(stroke) || stroke.length < 2) return
    const x0 = Number(stroke[0])
    const y0 = Number(stroke[1])
    if (!Number.isFinite(x0) || !Number.isFinite(y0)) return
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    if (stroke.length < 4) {
      ctx.lineTo(x0 <= 639.5 ? x0 + 0.5 : x0 - 0.5, y0 <= 389.5 ? y0 + 0.5 : y0 - 0.5)
    } else {
      for (let i = 2; i + 1 < stroke.length; i += 2) {
        ctx.lineTo(Number(stroke[i]), Number(stroke[i + 1]))
      }
    }
    ctx.stroke()
  }

  function sanitizeDraftStrokes(raw) {
    if (!Array.isArray(raw)) return { strokes: [], points: 0 }
    const strokes = []
    let points = 0
    for (let i = 0; i < raw.length && strokes.length < MAX_DRAFT_STROKES; i++) {
      const s = raw[i]
      if (!Array.isArray(s) || s.length < 2) continue
      const flat = []
      const len = s.length - (s.length % 2)
      for (let j = 0; j < len && points < MAX_DRAFT_POINTS; j += 2) {
        const x = Number(s[j])
        const y = Number(s[j + 1])
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue
        flat.push(clampRoundHalf(x, 640), clampRoundHalf(y, 390))
        points += 1
      }
      if (flat.length === 2 && points < MAX_DRAFT_POINTS) {
        const dx = flat[0] <= 639.5 ? flat[0] + 0.5 : flat[0] - 0.5
        const dy = flat[1] <= 389.5 ? flat[1] + 0.5 : flat[1] - 0.5
        flat.push(dx, dy)
        points += 1
      }
      if (flat.length >= 2) strokes.push(flat)
    }
    return { strokes, points }
  }

  function sanitizeDraftStamps(raw) {
    if (!Array.isArray(raw)) return []
    const stamps = []
    for (let i = 0; i < raw.length && stamps.length < 12; i++) {
      const st = raw[i]
      if (!Array.isArray(st) || st.length < 2) continue
      const x = Number(st[0])
      const y = Number(st[1])
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      stamps.push([clampRoundHalf(x, 640), clampRoundHalf(y, 390)])
    }
    return stamps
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
    let whisperIndex = 0
    let whisperBoard = false
    let whisperTimer = null

    let guestReplayRaf = null
    let guestKeyStep = null
    let releaseGuest = null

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
      mover.style.setProperty('--from-rx', key === 'note' ? '22deg' : key === 'whispers' ? '16deg' : '12deg')
      mover.style.setProperty('--from-rz', key === 'note' ? '-7deg' : key === 'whispers' ? '-4deg' : '-2deg')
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

    function cancelGuestReplay() {
      if (guestReplayRaf) {
        cancelAnimationFrame(guestReplayRaf)
        guestReplayRaf = null
      }
    }

    function stopGuestWork() {
      cancelGuestReplay()
      guestKeyStep = null
      releaseGuest?.()
      releaseGuest = null
    }

    function replayLeaf(canvas, page) {
      cancelGuestReplay()
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, 640, 390)
      setupInkStyle(ctx)

      const rawStrokes = Array.isArray(page && page.strokes) ? page.strokes : []
      const normStrokes = []
      const strokeSegs = []
      let totalSegs = 0

      for (let i = 0; i < rawStrokes.length; i++) {
        const s = rawStrokes[i]
        if (!Array.isArray(s) || s.length < 2) continue
        const clean = []
        const len = s.length - (s.length % 2)
        for (let j = 0; j < len; j += 2) {
          const x = Number(s[j])
          const y = Number(s[j + 1])
          if (Number.isFinite(x) && Number.isFinite(y)) clean.push(x, y)
        }
        if (clean.length === 2) {
          clean.push(
            clean[0] <= 639.5 ? clean[0] + 0.5 : clean[0] - 0.5,
            clean[1] <= 389.5 ? clean[1] + 0.5 : clean[1] - 0.5
          )
        }
        if (clean.length >= 4) {
          const segs = Math.floor(clean.length / 2) - 1
          normStrokes.push(clean)
          strokeSegs.push(segs)
          totalSegs += segs
        }
      }

      const rawStamps = Array.isArray(page && page.stamps) ? page.stamps : []
      const normStamps = []
      for (let i = 0; i < rawStamps.length; i++) {
        const st = rawStamps[i]
        if (!Array.isArray(st) || st.length < 2) continue
        const x = Number(st[0])
        const y = Number(st[1])
        if (Number.isFinite(x) && Number.isFinite(y)) normStamps.push([x, y])
      }

      function paintFinal() {
        ctx.clearRect(0, 0, 640, 390)
        setupInkStyle(ctx)
        for (let i = 0; i < normStrokes.length; i++) {
          drawFullStroke(ctx, normStrokes[i])
        }
        for (let i = 0; i < normStamps.length; i++) {
          drawVioletStamp(ctx, normStamps[i][0], normStamps[i][1], 1)
        }
      }

      if (prefersReducedMotion() || (totalSegs === 0 && normStamps.length === 0)) {
        paintFinal()
        return
      }

      const hasInk = totalSegs > 0
      const hasStamps = normStamps.length > 0
      const inkDuration = hasInk ? Math.min(4200, 480 + totalSegs * 5) : 0
      const stampStart = inkDuration + 20
      const stampPopDur = 150
      const stampGap = normStamps.length > 1 ? Math.min(36, 110 / (normStamps.length - 1)) : 0
      const totalDuration = hasStamps
        ? Math.max(inkDuration, stampStart + stampGap * (normStamps.length - 1) + stampPopDur)
        : inkDuration

      let startAt = 0

      function step(now) {
        if (!canvas.isConnected || activeKey !== 'guest' || closing) {
          guestReplayRaf = null
          return
        }
        if (!startAt) startAt = now
        const elapsed = now - startAt
        if (elapsed >= totalDuration) {
          guestReplayRaf = null
          paintFinal()
          return
        }

        ctx.clearRect(0, 0, 640, 390)
        setupInkStyle(ctx)

        if (hasInk) {
          const rawInk = Math.max(0, Math.min(1, elapsed / inkDuration))
          const easedInk = 1 - Math.pow(1 - rawInk, 1.45)
          let remSegs = easedInk * totalSegs

          for (let i = 0; i < normStrokes.length; i++) {
            if (remSegs <= 0) break
            const s = normStrokes[i]
            const segCount = strokeSegs[i]
            if (remSegs >= segCount) {
              drawFullStroke(ctx, s)
              remSegs -= segCount
            } else {
              const fullCount = Math.floor(remSegs)
              const frac = remSegs - fullCount
              ctx.beginPath()
              ctx.moveTo(s[0], s[1])
              for (let k = 1; k <= fullCount; k++) {
                ctx.lineTo(s[k * 2], s[k * 2 + 1])
              }
              if (frac > 0.001) {
                const ax = s[fullCount * 2]
                const ay = s[fullCount * 2 + 1]
                const bx = s[(fullCount + 1) * 2]
                const by = s[(fullCount + 1) * 2 + 1]
                ctx.lineTo(ax + (bx - ax) * frac, ay + (by - ay) * frac)
              }
              ctx.stroke()
              remSegs = 0
              break
            }
          }
        }

        if (hasStamps) {
          for (let i = 0; i < normStamps.length; i++) {
            const localT = (elapsed - (stampStart + i * stampGap)) / stampPopDur
            if (localT <= 0) continue
            if (localT >= 1) {
              drawVioletStamp(ctx, normStamps[i][0], normStamps[i][1], 1)
            } else {
              const sc =
                localT < 0.65
                  ? 0.35 + (localT / 0.65) * 0.75
                  : 1.1 - ((localT - 0.65) / 0.35) * 0.1
              drawVioletStamp(ctx, normStamps[i][0], normStamps[i][1], sc)
            }
          }
        }

        guestReplayRaf = requestAnimationFrame(step)
      }

      guestReplayRaf = requestAnimationFrame(step)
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
              '<div class="sketch-heading">' +
                '<div class="sketch-kicker">GUEST BOOK &nbsp;·&nbsp; 阁楼旅人册</div>' +
                '<h2 class="sketch-title">旅人留言簿</h2>' +
              '</div>' +
              '<div class="sketch-tabs" role="tablist" aria-label="留言簿视角">' +
                '<button type="button" role="tab" class="sketch-tab is-active" aria-selected="true" data-sketch-tab="write">✎ 留下一页</button>' +
                '<button type="button" role="tab" class="sketch-tab" aria-selected="false" data-sketch-tab="browse">翻看留言</button>' +
              '</div>' +
            '</div>' +
            '<div class="sketch-pane" data-sketch-pane="write">' +
              '<p class="sketch-note">随手画一笔，或留句话。草稿只存本机，公开装订后所有访客都能看到。</p>' +
              '<div class="sketch-canvas-wrap">' +
                '<canvas width="640" height="390" id="leaf" aria-label="手写画布"></canvas>' +
                '<div class="sketch-stamp-fx" aria-hidden="true"></div>' +
              '</div>' +
              '<div class="sketch-margins">' +
                '<input type="text" class="sketch-input sketch-input--author" maxlength="24" placeholder="落款（选填）" aria-label="落款">' +
                '<input type="text" class="sketch-input sketch-input--note" maxlength="80" placeholder="写给下一位旅人的话（选填）" aria-label="页边附言">' +
              '</div>' +
              '<div class="sketch-actions">' +
                '<button type="button" class="sketch-btn" id="wipe">重画</button>' +
                '<button type="button" class="sketch-btn" id="undoInk">撤笔</button>' +
                '<button type="button" class="sketch-btn sketch-btn--violet" id="stamp">盖一朵堇花</button>' +
                '<button type="button" class="sketch-btn sketch-btn--save" id="save">公开装订</button>' +
              '</div>' +
              '<p id="saved" role="status"></p>' +
            '</div>' +
            '<div class="sketch-pane" data-sketch-pane="browse" hidden>' +
              '<div class="sketch-browse-empty" hidden>' +
                '<p class="sketch-empty-msg" role="status"></p>' +
                '<div class="sketch-empty-actions">' +
                  '<button type="button" class="sketch-btn" data-sketch-retry hidden>重新翻阅</button>' +
                  '<button type="button" class="sketch-btn sketch-btn--save" data-sketch-tab="write">✎ 我也留一页</button>' +
                '</div>' +
              '</div>' +
              '<div class="sketch-browse-stage" hidden>' +
                '<div class="sketch-leaf-meta">' +
                  '<div class="sketch-leaf-stamp">' +
                    '<span class="sketch-leaf-no"></span>' +
                    '<span class="sketch-leaf-seq"></span>' +
                    '<time class="sketch-leaf-date"></time>' +
                  '</div>' +
                  '<span class="sketch-leaf-author"></span>' +
                '</div>' +
                '<div class="sketch-canvas-wrap sketch-canvas-wrap--browse">' +
                  '<canvas width="640" height="390" class="sketch-browse-canvas" aria-label="旅人留页笔迹"></canvas>' +
                '</div>' +
                '<p class="sketch-leaf-note" hidden></p>' +
                '<p class="sketch-fetch-status" role="status"></p>' +
                '<div class="sketch-browse-bar">' +
                  '<div class="sketch-pager">' +
                    '<button type="button" class="sketch-btn sketch-btn--compact" data-sketch-turn="-1">← 上一页</button>' +
                    '<span class="sketch-page-ind" aria-live="polite"></span>' +
                    '<button type="button" class="sketch-btn sketch-btn--compact" data-sketch-turn="1">下一页 →</button>' +
                  '</div>' +
                  '<div class="sketch-browse-tools">' +
                    '<button type="button" class="sketch-btn sketch-btn--ink" data-sketch-replay>落墨回放 ↻</button>' +
                    '<button type="button" class="sketch-btn sketch-btn--save" data-sketch-tab="write">✎ 我也留一页</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'

      const sheet = mover.querySelector('.sketch-sheet')
      const writeTabBtn = sheet.querySelector('[data-sketch-tab="write"]')
      const browseTabBtn = sheet.querySelector('[data-sketch-tab="browse"]')
      const writePane = sheet.querySelector('[data-sketch-pane="write"]')
      const browsePane = sheet.querySelector('[data-sketch-pane="browse"]')

      const leaf = sheet.querySelector('#leaf')
      const stampFx = sheet.querySelector('.sketch-stamp-fx')
      const authorInput = sheet.querySelector('.sketch-input--author')
      const noteInput = sheet.querySelector('.sketch-input--note')
      const wipeBtn = sheet.querySelector('#wipe')
      const undoBtn = sheet.querySelector('#undoInk')
      const stampBtn = sheet.querySelector('#stamp')
      const saveBtn = sheet.querySelector('#save')
      const saved = sheet.querySelector('#saved')
      const c = leaf.getContext('2d')

      const browseEmpty = sheet.querySelector('.sketch-browse-empty')
      const browseEmptyMsg = sheet.querySelector('.sketch-empty-msg')
      const browseRetryBtn = sheet.querySelector('[data-sketch-retry]')
      const browseStage = sheet.querySelector('.sketch-browse-stage')
      const browseCanvas = sheet.querySelector('.sketch-browse-canvas')
      const leafNoEl = sheet.querySelector('.sketch-leaf-no')
      const leafSeqEl = sheet.querySelector('.sketch-leaf-seq')
      const leafDateEl = sheet.querySelector('.sketch-leaf-date')
      const leafAuthorEl = sheet.querySelector('.sketch-leaf-author')
      const leafNoteEl = sheet.querySelector('.sketch-leaf-note')
      const prevBtn = sheet.querySelector('[data-sketch-turn="-1"]')
      const nextBtn = sheet.querySelector('[data-sketch-turn="1"]')
      const pageIndEl = sheet.querySelector('[data-sketch-page-ind], .sketch-page-ind')
      const replayBtn = sheet.querySelector('[data-sketch-replay]')

      let mode = 'write'
      let browseIdx = 0
      let remotePages = [], remoteTotal = null, remoteNextCursor = null
      let loading = false, remoteError = false, disposed = false
      let getCtrl = null, postCtrl = null
      const fetchStatus = sheet.querySelector('.sketch-fetch-status')
      releaseGuest = () => {
        disposed = true
        getCtrl?.abort()
        postCtrl?.abort()
      }

      let draftStrokes = []
      let draftStamps = []
      let totalDraftPoints = 0
      let hasLegacyRaster = false
      let legacyImg = null
      let legacyLoaded = false
      let lastUploadedSig = ''
      let lastUploadedSeq = null

      function redrawWriteCanvas() {
        c.clearRect(0, 0, 640, 390)
        if (hasLegacyRaster && legacyLoaded && legacyImg) {
          c.drawImage(legacyImg, 0, 0, 640, 390)
        }
        setupInkStyle(c)
        for (let i = 0; i < draftStrokes.length; i++) {
          drawFullStroke(c, draftStrokes[i])
        }
        for (let i = 0; i < draftStamps.length; i++) {
          drawVioletStamp(c, draftStamps[i][0], draftStamps[i][1], 1)
        }
      }

      // Restore vector draft (attic.sketch.v1) synchronously or legacy dataURL (attic.sketch)
      let hadV1 = false
      let legacyUrl = null
      try {
        const rawV1 = localStorage.getItem(SKETCH_DRAFT_KEY)
        if (rawV1) {
          const parsed = JSON.parse(rawV1)
          if (parsed && typeof parsed === 'object') {
            hadV1 = true
            const cleanStrokes = sanitizeDraftStrokes(parsed.strokes)
            draftStrokes = cleanStrokes.strokes
            totalDraftPoints = cleanStrokes.points
            draftStamps = sanitizeDraftStamps(parsed.stamps)
            if (typeof parsed.author === 'string') authorInput.value = parsed.author.slice(0, 24)
            if (typeof parsed.note === 'string') noteInput.value = parsed.note.slice(0, 80)
            hasLegacyRaster = Boolean(parsed.hasLegacy)
            if (Number.isSafeInteger(parsed.published)) {
              lastUploadedSeq = parsed.published
              lastUploadedSig = signature()
              renderBoundStatus(lastUploadedSeq)
            }
          }
        }
      } catch {}

      try {
        legacyUrl = localStorage.getItem(SKETCH_LEGACY_KEY)
        if (!hadV1 && legacyUrl) {
          hasLegacyRaster = true
        }
      } catch {}

      redrawWriteCanvas()

      if (hasLegacyRaster && !legacyUrl) hasLegacyRaster = false
      if (hasLegacyRaster && legacyUrl) {
        saveBtn.disabled = true
        saved.textContent = '这是旧版的本机画稿，仅供自己查看。重画后可以公开新的一页。'
        try {
          legacyImg = new Image()
          legacyImg.onload = () => {
            if (!hasLegacyRaster || !leaf.isConnected) return
            legacyLoaded = true
            redrawWriteCanvas()
          }
          legacyImg.src = legacyUrl
        } catch {}
      }

      setupInkStyle(c)

      function updateBrowseTabBadge() {
        const count =
          typeof remoteTotal === 'number'
            ? Math.max(remoteTotal, remotePages.length)
            : remotePages.length
        browseTabBtn.textContent = count > 0 ? '翻看留言 · ' + count : '翻看留言'
      }

      function syncBrowseUI({ replay = false } = {}) {
        if (!sheet.isConnected) return
        updateBrowseTabBadge()
        if (mode !== 'browse') return

        if (remotePages.length === 0) {
          cancelGuestReplay()
          browseStage.hidden = true
          browseEmpty.hidden = false
          if (loading) {
            browseEmptyMsg.textContent = '正在翻开阁楼的旧纸页…'
            browseRetryBtn.hidden = true
          } else if (remoteError) {
            browseEmptyMsg.textContent = '暂时没能翻开留言簿，请稍后重试。'
            browseRetryBtn.hidden = false
          } else {
            browseEmptyMsg.textContent = '纸页还是空的。愿意留下第一笔吗？'
            browseRetryBtn.hidden = true
          }
          return
        }

        if (browseIdx < 0) browseIdx = 0
        if (browseIdx >= remotePages.length) browseIdx = remotePages.length - 1

        browseEmpty.hidden = true
        browseStage.hidden = false

        const page = remotePages[browseIdx]
        const seqStr = pad2(page.seq)
        leafNoEl.textContent = 'LEAF No. ' + seqStr
        leafSeqEl.textContent = '✽'
        leafDateEl.textContent = formatLeafDate(page.createdAt)
        const authorName = String(page.author || '').trim() || '匿名的旅人'
        leafAuthorEl.textContent = '— ' + authorName

        const noteText = String(page.note || '').trim()
        if (noteText) {
          leafNoteEl.textContent = noteText
          leafNoteEl.hidden = false
        } else {
          leafNoteEl.textContent = ''
          leafNoteEl.hidden = true
        }

        const totalCount = Math.max(
          remotePages.length,
          typeof remoteTotal === 'number' ? remoteTotal : remotePages.length
        )
        pageIndEl.textContent = '第 ' + (browseIdx + 1) + ' / ' + totalCount + ' 页'

        prevBtn.disabled = browseIdx <= 0
        const boundary = browseIdx === remotePages.length - 1
        nextBtn.disabled = boundary && (!remoteNextCursor || loading)
        nextBtn.textContent = boundary && remoteError && remoteNextCursor ? '重试 →' : '下一页 →'
        fetchStatus.textContent = boundary && loading ? '正在取下一叠纸…' :
          boundary && remoteError && remoteNextCursor ? '取页失败，点击重试。' : ''
        replayBtn.hidden = !page.strokes?.length && !page.stamps?.length
        browseStage.classList.toggle('text-only', replayBtn.hidden)
        if (replay) replayLeaf(browseCanvas, page)
      }

      // Only fetch more pages after an explicit page turn. A failed cursor
      // remains available for retry, with the current page still readable.
      async function fetchRemotePages({ reset = false, cursor = null } = {}) {
        if (loading || disposed || (!reset && !cursor)) return
        loading = true
        remoteError = false
        const from = browseIdx
        const ctrl = getCtrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), 8000)
        syncBrowseUI()
        try {
          const url = new URL(GUESTBOOK_API)
          url.searchParams.set('limit', 25)
          if (cursor) url.searchParams.set('cursor', cursor)
          const res = await fetch(url, {signal:ctrl.signal})
          const data = await res.json()
          if (!res.ok || !data.ok || !Array.isArray(data.pages)) throw Error('unavailable')
          if (disposed || getCtrl !== ctrl) return
          const oldCount = remotePages.length
          const seen = new Set(remotePages.map(p => p.seq))
          const incoming = data.pages.filter(p => Number.isSafeInteger(p.seq) && !seen.has(p.seq))
          remotePages.push(...incoming)
          remoteTotal = Math.max(Number(data.total) || 0, remotePages.length)
          remoteNextCursor = remotePages.length < remoteTotal && data.nextCursor !== cursor
            ? data.nextCursor || null : null
          if (!reset && mode === 'browse' && from === browseIdx && incoming.length) browseIdx = oldCount
        } catch {
          if (getCtrl === ctrl) remoteError = true
        } finally {
          clearTimeout(timer)
          if (!disposed && getCtrl === ctrl) {
            getCtrl = null
            loading = false
            syncBrowseUI({replay: !remoteError})
          }
        }
      }

      function switchMode(nextMode, targetIdx) {
        if (nextMode !== 'write' && nextMode !== 'browse') return
        mode = nextMode
        const isWrite = mode === 'write'

        writeTabBtn.classList.toggle('is-active', isWrite)
        writeTabBtn.setAttribute('aria-selected', String(isWrite))
        browseTabBtn.classList.toggle('is-active', !isWrite)
        browseTabBtn.setAttribute('aria-selected', String(!isWrite))

        writePane.hidden = !isWrite
        browsePane.hidden = isWrite

        if (isWrite) {
          cancelGuestReplay()
        } else {
          if (typeof targetIdx === 'number') browseIdx = targetIdx
          syncBrowseUI({ replay: true })
        }
      }

      function turnBrowsePage(delta) {
        if (mode !== 'browse' || remotePages.length === 0) return
        const next = browseIdx + delta
        if (next < 0) return
        if (next < remotePages.length) {
          browseIdx = next
          syncBrowseUI({ replay: true })
          return
        }
        if (delta > 0 && remoteNextCursor !== null) {
          fetchRemotePages({ cursor: remoteNextCursor })
        }
      }

      guestKeyStep = delta => {
        if (mode === 'browse') {
          turnBrowsePage(delta)
          return true
        }
        return false
      }

      // Pointer drawing & vector stroke recording on #leaf
      function point(e) {
        const r = leaf.getBoundingClientRect()
        return [
          clampRoundHalf((e.clientX - r.left) * (640 / Math.max(1, r.width)), 640),
          clampRoundHalf((e.clientY - r.top) * (390 / Math.max(1, r.height)), 390)
        ]
      }

      let activePointerId = null
      let currentStroke = null
      let lastDrawX = 0
      let lastDrawY = 0

      leaf.onpointerdown = e => {
        if (e.button !== 0 || activePointerId !== null || postCtrl || hasLegacyRaster) return
        if (draftStrokes.length >= MAX_DRAFT_STROKES || totalDraftPoints+2 > MAX_DRAFT_POINTS) {
          saved.textContent = '纸面已满，可以装订或重画。'
          return
        }
        leaf.setPointerCapture(e.pointerId)
        activePointerId = e.pointerId
        const [x,y] = point(e)
        currentStroke = [x,y]
        totalDraftPoints++
        lastDrawX=x
        lastDrawY=y
        setupInkStyle(c)
      }

      leaf.onpointermove = e => {
        if (activePointerId !== e.pointerId || !currentStroke) return
        const [x,y] = point(e)
        if (Math.hypot(x-lastDrawX,y-lastDrawY)<1.8) return
        if (totalDraftPoints >= MAX_DRAFT_POINTS) {
          saved.textContent = '纸面已满，可以装订或重画。'
          return
        }
        c.beginPath()
        c.moveTo(lastDrawX,lastDrawY)
        c.lineTo(x,y)
        c.stroke()
        currentStroke.push(x,y)
        totalDraftPoints++
        lastDrawX=x
        lastDrawY=y
      }

      function finishStroke(e) {
        if (activePointerId !== e.pointerId) return
        try {
          if (leaf.hasPointerCapture(e.pointerId)) {
            leaf.releasePointerCapture(e.pointerId)
          }
        } catch {}
        activePointerId = null
        if (!currentStroke) return

        if (currentStroke.length === 2) {
          const x = currentStroke[0]
          const y = currentStroke[1]
          const dx = x <= 639.5 ? x + 0.5 : x - 0.5
          const dy = y <= 389.5 ? y + 0.5 : y - 0.5
          currentStroke.push(dx, dy)
          totalDraftPoints += 1
          setupInkStyle(c)
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(dx, dy)
          c.stroke()
        }

        draftStrokes.push(currentStroke)
        currentStroke = null
        saveDraft()
      }

      leaf.onlostpointercapture = finishStroke
      leaf.onpointerup = finishStroke
      leaf.onpointercancel = finishStroke

      stampBtn.onclick = () => {
        if (hasLegacyRaster || activePointerId !== null) return
        if (draftStamps.length >= MAX_DRAFT_STAMPS) {
          saved.textContent = '这一页已经盖满八朵堇花啦。'
          return
        }

        let chosen = STAMP_SPOTS[0]
        for (let i = 0; i < STAMP_SPOTS.length; i++) {
          const candidate = STAMP_SPOTS[i]
          const occupied = draftStamps.some(
            st => Math.hypot(st[0] - candidate[0], st[1] - candidate[1]) < 16
          )
          if (!occupied) {
            chosen = candidate
            break
          }
        }

        draftStamps.push([chosen[0], chosen[1]])
        drawVioletStamp(c, chosen[0], chosen[1], 1)
        saveDraft()

        if (!prefersReducedMotion()) {
          stampFx.style.left = ((chosen[0] / 640) * 100).toFixed(2) + '%'
          stampFx.style.top = ((chosen[1] / 390) * 100).toFixed(2) + '%'
          sheet.classList.add('is-stamping')
          setTimeout(() => sheet.classList.remove('is-stamping'), 170)
          stampFx.classList.remove('is-active')
          void stampFx.offsetWidth
          stampFx.classList.add('is-active')
        }
      }

      wipeBtn.onclick = () => {
        if (activePointerId !== null) return
        if (hasLegacyRaster && !window.confirm('将另起一页。原来的画稿仍保留在本机，继续吗？')) return
        saveBtn.disabled = false
        stampBtn.disabled = false
        authorInput.disabled = noteInput.disabled = false
        c.clearRect(0, 0, 640, 390)
        draftStrokes = []
        draftStamps = []
        totalDraftPoints = 0
        currentStroke = null
        activePointerId = null
        hasLegacyRaster = false
        legacyImg = null
        legacyLoaded = false
        saveDraft()
      }

      undoBtn.onclick = () => {
        if (activePointerId !== null || !draftStrokes.length) return
        totalDraftPoints -= draftStrokes.pop().length / 2
        redrawWriteCanvas()
        saveDraft()
      }

      function renderBoundStatus(seq) {
        saved.innerHTML =
          '已装订进阁楼 · 第 ' +
          escapeHTML(pad2(seq)) +
          ' 页 <button type="button" class="sketch-saved-link" data-sketch-peek="'+Number(seq)+'">翻看留言 →</button>' +
          ' <button type="button" class="sketch-saved-link" data-sketch-new>另起一页</button>'
      }

      function payload() {
        return {author:authorInput.value.trim(), note:noteInput.value.trim(),
          strokes:draftStrokes, stamps:draftStamps}
      }

      function signature() { return JSON.stringify(payload()) }

      function saveDraft() {
        undoBtn.disabled = !draftStrokes.length
        const published = lastUploadedSig === signature() ? lastUploadedSeq : null
        try {
          localStorage.setItem(SKETCH_DRAFT_KEY, JSON.stringify({...payload(),published}))
          if (published) renderBoundStatus(published)
          else saved.textContent = '草稿已留在本机'
          return true
        } catch {
          saved.textContent = '浏览器无法保存草稿，请勿关闭。'
          return false
        }
      }

      authorInput.oninput = noteInput.oninput = saveDraft
      const controls = [authorInput, noteInput, saveBtn, stampBtn, wipeBtn, undoBtn]
      undoBtn.disabled = !draftStrokes.length || hasLegacyRaster
      if (hasLegacyRaster) controls.slice(0,4).forEach(el => el.disabled = true)

      saveBtn.onclick = async () => {
        if (postCtrl || activePointerId !== null || hasLegacyRaster) return
        const body = signature()
        if (lastUploadedSig === body && lastUploadedSeq !== null) {
          renderBoundStatus(lastUploadedSeq)
          return
        }
        const localOk = saveDraft()
        if (!draftStrokes.length && !draftStamps.length && !noteInput.value.trim()) {
          saved.textContent = '画一笔、盖一朵堇花，或写句附言再装订吧。'
          return
        }
        const ctrl = postCtrl = new AbortController()
        controls.forEach(el => el.disabled = true)
        saved.textContent = '正在装订…'
        const timer = setTimeout(() => ctrl.abort(),8000)
        try {
          const res = await fetch(GUESTBOOK_API,{
            method:'POST',headers:{'Content-Type':'application/json'},body,signal:ctrl.signal
          })
          const data = await res.json()
          if (disposed) return
          if (!res.ok || !data.ok || !Number.isSafeInteger(data.page?.seq)) {
            if (res.status >= 500) throw Error('unavailable')
            saved.textContent = (data.error || '未能装订，请稍后再试。') + (localOk ? ' 草稿已保留。' : '')
            return
          }
          const page = data.page
          const prev = remotePages[browseIdx]
          if (!remotePages.some(p => p.seq === page.seq)) {
            remotePages.unshift(page)
            remoteTotal = Math.max(remotePages.length,(remoteTotal || 0)+1)
          }
          if (prev) browseIdx = remotePages.indexOf(prev)
          lastUploadedSig = body
          lastUploadedSeq = page.seq
          saveDraft()
          renderBoundStatus(page.seq)
          syncBrowseUI({replay: !prev})
          if (remoteError && !remoteNextCursor) fetchRemotePages({reset:true})
        } catch {
          if (!disposed) saved.textContent = '未能确认是否公开，请先翻看留言。' +
            (localOk ? '草稿已保留。' : '本机未能保存，请勿关闭。')
        } finally {
          clearTimeout(timer)
          postCtrl = null
          controls.forEach(el => el.disabled = false)
          undoBtn.disabled = !draftStrokes.length
        }
      }

      sheet.addEventListener('click', e => {
        if (e.target.closest('[data-sketch-new]')) {
          if (postCtrl || activePointerId !== null || lastUploadedSig !== signature()) return
          noteInput.value = ''
          wipeBtn.click()
          noteInput.focus()
          return
        }
        const tabBtn = e.target.closest('[data-sketch-tab]')
        if (tabBtn) {
          switchMode(tabBtn.dataset.sketchTab)
          return
        }
        const peekBtn = e.target.closest('[data-sketch-peek]')
        if (peekBtn) {
          const index = remotePages.findIndex(page => page.seq === Number(peekBtn.dataset.sketchPeek))
          switchMode('browse', Math.max(0,index))
          return
        }
        const turnBtn = e.target.closest('[data-sketch-turn]')
        if (turnBtn) {
          turnBrowsePage(Number(turnBtn.dataset.sketchTurn) || 1)
          return
        }
        if (e.target.closest('[data-sketch-replay]')) {
          if (mode === 'browse' && remotePages[browseIdx]) {
            replayLeaf(browseCanvas, remotePages[browseIdx])
          }
          return
        }
        if (e.target.closest('[data-sketch-retry]')) {
          fetchRemotePages({ reset: true })
        }
      })

      updateBrowseTabBadge()
      fetchRemotePages({ reset: true })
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
      const rawNow =
        window.atticNotes && typeof window.atticNotes.now === 'object' && window.atticNotes.now
          ? window.atticNotes.now
          : null

      const stamp = rawNow && rawNow.stamp ? String(rawNow.stamp) : 'WORK IN PROGRESS · 01'
      const updated = rawNow && rawNow.updated ? String(rawNow.updated).trim() : ''
      const title = rawNow && rawNow.title ? String(rawNow.title) : '给博客换间屋子'
      const lead = rawNow
        ? String(rawNow.lead ?? '').trim()
        : '这间阁楼正在施工。先把旧文搬上书架，再让屋里多一些值得停下来的细节。'
      const fallbackSecond = rawNow ? '' : '下一处想去的地方，是盛夏的海边车站。'
      const items =
        rawNow && Array.isArray(rawNow.items)
          ? rawNow.items.filter(it => it && (it.tag || it.text))
          : []
      const linkLabel = rawNow ? String(rawNow.linkLabel ?? '').trim() : '去看看它从前的样子'
      const linkGo = rawNow ? String(rawNow.linkGo ?? '').trim() : 'desktop'

      const checklistHTML = items.length
        ? '<ul class="luggage-list">' +
          items
            .map(it => {
              const tag = String(it.tag ?? '').trim()
              const text = String(it.text ?? '').trim()
              const isWarm = /进行|doing|wip|now/i.test(tag)
              return (
                '<li class="luggage-item">' +
                  (tag
                    ? '<span class="luggage-item-tag' +
                      (isWarm ? ' luggage-item-tag--warm' : '') +
                      '">' +
                      escapeHTML(tag) +
                      '</span>'
                    : '') +
                  '<span class="luggage-item-text">' + escapeHTML(text) + '</span>' +
                '</li>'
              )
            })
            .join('') +
          '</ul>'
        : ''

      const stubHTML =
        linkLabel && linkGo
          ? '<div class="luggage-stub">' +
              '<button type="button" class="luggage-action" data-go="' + escapeHTML(linkGo) + '">' +
                '<span>' + escapeHTML(linkLabel) + '</span><em>→</em>' +
              '</button>' +
            '</div>'
          : ''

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
            '<div class="luggage-meta">' +
              '<span class="luggage-stamp">' + escapeHTML(stamp) + '</span>' +
              (updated ? '<time class="luggage-updated">' + escapeHTML(updated) + '</time>' : '') +
            '</div>' +
            '<h2 class="luggage-title">' + escapeHTML(title) + '</h2>' +
            (lead ? '<p class="luggage-lead">' + escapeHTML(lead) + '</p>' : '') +
            (fallbackSecond ? '<p>' + escapeHTML(fallbackSecond) + '</p>' : '') +
            checklistHTML +
            stubHTML +
          '</div>' +
        '</div>'
    }

    // ========================================================================
    // Hidden Wall Pinned Memo Deck — 隐身「碎碎念」卡片夹 (key === 'whispers')
    // ========================================================================
    function getWhispersList() {
      const raw =
        window.atticNotes && Array.isArray(window.atticNotes.whispers)
          ? window.atticNotes.whispers
          : []
      return raw
        .filter(
          it =>
            it &&
            typeof it === 'object' &&
            (String(it.text ?? '').trim() || String(it.mood ?? '').trim() || String(it.date ?? '').trim())
        )
        .map((it, i) => ({
          date: String(it.date ?? '').trim(),
          mood: String(it.mood ?? '').trim(),
          paper: WHISPER_PAPERS.includes(it.paper)
            ? it.paper
            : WHISPER_PAPERS[i % WHISPER_PAPERS.length],
          text: String(it.text ?? '')
        }))
    }

    function pinClassForPaper(paper) {
      if (paper === 'violet') return 'whisper-pin--washi'
      if (paper === 'polaroid') return 'whisper-pin--pinhole'
      if (paper === 'kraft') return 'whisper-pin--tack'
      return 'whisper-pin--brass'
    }

    function buildWhisperSlipInner(item, idx, total, { inBoard = false } = {}) {
      const dismissHTML = inBoard
        ? ''
        : '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="钉回墙上">× 钉回墙上</button>'

      const polaroidFrameHTML =
        item.paper === 'polaroid'
          ? '<div class="whisper-polaroid-shot" aria-hidden="true">' +
              '<span class="whisper-polaroid-stars"></span>' +
              '<span class="whisper-polaroid-glow"></span>' +
            '</div>'
          : ''

      const cueText = inBoard
        ? '叠回细看 ↗'
        : total > 1
          ? '轻触纸面翻下一张 ↻'
          : '书桌墙上的便签'

      return (
        '<span class="whisper-pin ' + pinClassForPaper(item.paper) + '" aria-hidden="true"></span>' +
        dismissHTML +
        polaroidFrameHTML +
        '<div class="whisper-head">' +
          (item.date ? '<time class="whisper-date">' + escapeHTML(item.date) + '</time>' : '<span class="whisper-date">WINTER ATTIC</span>') +
          (item.mood ? '<span class="whisper-mood">' + escapeHTML(item.mood) + '</span>' : '') +
        '</div>' +
        '<div class="whisper-body">' + formatWhisperText(item.text) + '</div>' +
        '<div class="whisper-foot">' +
          '<span class="whisper-cue">' + cueText + '</span>' +
          '<span class="whisper-count">' + pad2(idx + 1) + ' / ' + pad2(total) + '</span>' +
        '</div>'
      )
    }

    function buildDeckStackNodes(list, activeIdx, risingDir) {
      const total = list.length
      const peekCount = Math.min(3, Math.max(0, total - 1))
      let html = ''
      for (let d = peekCount; d >= 1; d--) {
        const peekItem = list[(activeIdx + d) % total]
        html +=
          '<div class="whisper-slip whisper-slip--' +
            peekItem.paper +
            ' whisper-slip--peek whisper-slip--peek-' +
            d +
            '" aria-hidden="true">' +
            '<span class="whisper-pin ' + pinClassForPaper(peekItem.paper) + '"></span>' +
          '</div>'
      }
      const current = list[activeIdx]
      const riseClass =
        risingDir && !prefersReducedMotion()
          ? risingDir > 0
            ? ' is-rising-next'
            : ' is-rising-prev'
          : ''
      html +=
        '<article class="whisper-slip whisper-slip--' +
          current.paper +
          ' whisper-slip--active' +
          riseClass +
          (total > 1 ? ' is-riffleable' : '') +
          '" data-whisper-active>' +
          buildWhisperSlipInner(current, activeIdx, total, { inBoard: false }) +
        '</article>'
      return html
    }

    function paintWhispersView({ transitionMode = false } = {}) {
      clearTimeout(whisperTimer)
      whisperTimer = null

      const list = getWhispersList()
      mover.classList.toggle('prop-mover--board', Boolean(whisperBoard && list.length))

      if (!list.length) {
        mover.innerHTML =
          '<div class="whispers-prop">' +
            '<div class="whisper-stack">' +
              '<article class="whisper-slip whisper-slip--cream whisper-slip--active whisper-slip--empty">' +
                '<span class="whisper-pin whisper-pin--brass" aria-hidden="true"></span>' +
                '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="钉回墙上">× 钉回墙上</button>' +
                '<div class="whisper-head">' +
                  '<span class="whisper-date">WALL MEMOS</span>' +
                '</div>' +
                '<div class="whisper-body"><p>墙上还空着，等风吹来新的字条。</p></div>' +
              '</article>' +
            '</div>' +
          '</div>'
        return
      }

      if (whisperIndex < 0 || whisperIndex >= list.length) whisperIndex = 0
      const modeAnim = transitionMode && !prefersReducedMotion() ? ' is-mode-enter' : ''

      if (whisperBoard) {
        mover.innerHTML =
          '<div class="whispers-prop is-board' + modeAnim + '">' +
            '<div class="whispers-board">' +
              '<button type="button" class="prop-dismiss prop-dismiss--paper" data-dismiss="close" aria-label="钉回墙上">× 钉回墙上</button>' +
              '<div class="whispers-board-head">' +
                '<div class="whispers-board-heading">' +
                  '<div class="whispers-board-kicker">WALL PINBOARD &nbsp;·&nbsp; ' + pad2(list.length) + ' SLIPS</div>' +
                  '<h2 class="whispers-board-title">书桌墙上的便签</h2>' +
                '</div>' +
                '<button type="button" class="whisper-btn whisper-btn--mode" data-whisper-mode>叠回一沓</button>' +
              '</div>' +
              '<div class="whispers-grid">' +
                list
                  .map(
                    (item, i) =>
                      '<article class="whisper-slip whisper-slip--' +
                        item.paper +
                        ' whisper-slip--pinned' +
                        (i === whisperIndex ? ' is-selected' : '') +
                        '" data-whisper-pick="' +
                        i +
                        '" tabindex="0" role="button" aria-label="查看第 ' +
                        pad2(i + 1) +
                        ' 张便签">' +
                        buildWhisperSlipInner(item, i, list.length, { inBoard: true }) +
                      '</article>'
                  )
                  .join('') +
              '</div>' +
            '</div>' +
          '</div>'
        return
      }

      const tabsHTML =
        list.length > 1
          ? '<div class="whisper-tabs" role="tablist" aria-label="便签索引">' +
              list
                .map(
                  (it, i) =>
                    '<button type="button" role="tab" class="whisper-tab whisper-tab--' +
                      it.paper +
                      (i === whisperIndex ? ' is-active' : '') +
                      '" aria-selected="' +
                      String(i === whisperIndex) +
                      '" data-whisper-idx="' +
                      i +
                      '" aria-label="第 ' +
                      pad2(i + 1) +
                      ' 张便签' +
                      (it.mood ? ' · ' + escapeHTML(it.mood) : '') +
                      '">' +
                      '<span>' + pad2(i + 1) + '</span>' +
                    '</button>'
                )
                .join('') +
            '</div>'
          : ''

      const controlsHTML =
        '<div class="whisper-controls">' +
          (list.length > 1
            ? '<div class="whisper-nav">' +
                '<button type="button" class="whisper-btn" data-whisper-step="-1" aria-label="上一张便签">← 上一张</button>' +
                '<button type="button" class="whisper-btn" data-whisper-step="1" aria-label="下一张便签">下一张 ↻</button>' +
              '</div>'
            : '<span></span>') +
          '<button type="button" class="whisper-btn whisper-btn--mode" data-whisper-mode>摊开全部</button>' +
        '</div>'

      mover.innerHTML =
        '<div class="whispers-prop' + modeAnim + '">' +
          '<div class="whisper-stack">' +
            buildDeckStackNodes(list, whisperIndex, 0) +
          '</div>' +
          tabsHTML +
          controlsHTML +
        '</div>'
    }

    function goToWhisper(nextIdx, dirHint) {
      const list = getWhispersList()
      if (list.length <= 1) return
      const target = ((nextIdx % list.length) + list.length) % list.length
      if (target === whisperIndex) return

      const dir = dirHint || (target > whisperIndex ? 1 : -1)
      whisperIndex = target

      if (whisperBoard) {
        const cards = mover.querySelectorAll('[data-whisper-pick]')
        cards.forEach((el, i) => el.classList.toggle('is-selected', i === whisperIndex))
        const picked = cards[whisperIndex]
        if (picked && typeof picked.scrollIntoView === 'function') {
          picked.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
        }
        return
      }

      const stack = mover.querySelector('.whisper-stack')
      if (!stack || prefersReducedMotion()) {
        paintWhispersView()
        return
      }

      clearTimeout(whisperTimer)
      const prevActive = stack.querySelector('[data-whisper-active]')
      let ghost = null
      if (prevActive) {
        ghost = prevActive.cloneNode(true)
        ghost.removeAttribute('data-whisper-active')
        ghost.setAttribute('aria-hidden', 'true')
        ghost.classList.remove('whisper-slip--active', 'is-rising-next', 'is-rising-prev', 'is-riffleable')
        ghost.classList.add('whisper-slip--outgoing', dir > 0 ? 'is-peel-next' : 'is-peel-prev')
        const ghostDismiss = ghost.querySelector('[data-dismiss]')
        if (ghostDismiss) ghostDismiss.removeAttribute('data-dismiss')
      }

      stack.innerHTML = buildDeckStackNodes(list, whisperIndex, dir)
      if (ghost) {
        stack.appendChild(ghost)
        whisperTimer = setTimeout(() => {
          if (ghost && ghost.parentNode) ghost.remove()
          whisperTimer = null
        }, 280)
      }

      mover.querySelectorAll('[data-whisper-idx]').forEach((tab, i) => {
        const active = i === whisperIndex
        tab.classList.toggle('is-active', active)
        tab.setAttribute('aria-selected', String(active))
      })
    }

    function stepWhisper(delta) {
      const list = getWhispersList()
      if (list.length <= 1) return
      goToWhisper(whisperIndex + delta, delta >= 0 ? 1 : -1)
    }

    function renderWhispers() {
      mover.setAttribute('aria-label', '墙上便签')
      whisperBoard = false
      const list = getWhispersList()
      if (whisperIndex >= list.length) whisperIndex = 0
      paintWhispersView()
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
      whispers: renderWhispers,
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
      clearTimeout(whisperTimer)
      stopTurntableLoop()
      stopGuestWork()

      const wasOpen = activeKey !== null && !closing
      activeKey = key
      closing = false

      applyOriginVars(key, originRect)
      mover.classList.remove('prop-mover--music', 'prop-mover--board')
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
      clearTimeout(whisperTimer)
      stopGuestWork()
      closeTimer = null
      whisperTimer = null
      closing = false
      activeKey = null
      stage.classList.remove('is-open', 'is-closing')
      stage.hidden = true
      stage.setAttribute('aria-hidden', 'true')
      mover.classList.remove('prop-mover--music', 'prop-mover--board')
      mover.innerHTML = ''
      if (notify && typeof onClose === 'function') onClose()
    }

    function close() {
      if (!activeKey || closing) return
      clearTimeout(closeTimer)
      clearTimeout(armBreatheTimer)
      clearTimeout(whisperTimer)
      stopTurntableLoop()
      stopGuestWork()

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
        return
      }

      if (activeKey === 'whispers' && !closing) {
        const modeBtn = e.target.closest('[data-whisper-mode]')
        if (modeBtn) {
          whisperBoard = !whisperBoard
          paintWhispersView({ transitionMode: true })
          return
        }
        const stepBtn = e.target.closest('[data-whisper-step]')
        if (stepBtn) {
          stepWhisper(Number(stepBtn.dataset.whisperStep) || 1)
          return
        }
        const tabBtn = e.target.closest('[data-whisper-idx]')
        if (tabBtn) {
          goToWhisper(Number(tabBtn.dataset.whisperIdx) || 0)
          return
        }
        const pickCard = e.target.closest('[data-whisper-pick]')
        if (pickCard) {
          const sel = window.getSelection && window.getSelection()
          if (sel && String(sel).length > 0) return
          whisperIndex = Number(pickCard.dataset.whisperPick) || 0
          whisperBoard = false
          paintWhispersView({ transitionMode: true })
          return
        }
        const activeSlip = e.target.closest('[data-whisper-active]')
        if (activeSlip && !e.target.closest('button, a')) {
          const sel = window.getSelection && window.getSelection()
          if (sel && String(sel).length > 0) return
          stepWhisper(1)
        }
      }
    })

    mover.addEventListener('keydown', e => {
      if (activeKey !== 'whispers' || closing) return
      const pickCard = e.target.closest('[data-whisper-pick]')
      if (pickCard && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        whisperIndex = Number(pickCard.dataset.whisperPick) || 0
        whisperBoard = false
        paintWhispersView({ transitionMode: true })
      }
    })

    // Subtle 3D cursor tilt parallax on floating paper/tag cards
    mover.addEventListener('pointermove', e => {
      if (!activeKey || closing || prefersReducedMotion() || isCoarsePointer()) return
      const pose = REST_POSE[activeKey]
      if (!pose || !pose.tilt) return
      const r = mover.getBoundingClientRect()
      if (!r.width || !r.height) return
      const tiltScale = activeKey === 'whispers' && whisperBoard ? 0.42 : 1
      const tilt = pose.tilt * tiltScale
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2
      mover.style.setProperty('--tilt-x', (-ny * tilt).toFixed(2) + 'deg')
      mover.style.setProperty('--tilt-y', (nx * tilt).toFixed(2) + 'deg')
    })

    mover.addEventListener('pointerleave', () => {
      mover.style.setProperty('--tilt-x', '0deg')
      mover.style.setProperty('--tilt-y', '0deg')
    })

    // Capture Escape (& ArrowLeft/ArrowRight for whispers) while a prop is open
    document.addEventListener(
      'keydown',
      e => {
        if (!isOpen() || e.ctrlKey || e.metaKey || e.altKey) return
        const reader = document.getElementById('reader')
        if (reader && reader.open) return
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close()
          return
        }
        if (activeKey === 'whispers' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault()
          e.stopPropagation()
          stepWhisper(e.key === 'ArrowRight' ? 1 : -1)
          return
        }
        if (
          activeKey === 'guest' &&
          typeof guestKeyStep === 'function' &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
          !e.target.closest('input, textarea')
        ) {
          if (guestKeyStep(e.key === 'ArrowRight' ? 1 : -1)) {
            e.preventDefault()
            e.stopPropagation()
          }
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
