// 3D Physical Book Pickup, Tactile Bound Paper Folio & Diegetic Attic Bookshelf
;(function () {
  const SHELF_PALETTES = [
    { c1: '#642b2e', c2: '#42191c', foil: '#ebd09c' }, // Burgundy Claret
    { c1: '#334739', c2: '#1f2d23', foil: '#e3ca96' }, // Forest Olive
    { c1: '#2b3a4d', c2: '#1a2432', foil: '#e2c998' }, // Midnight Slate
    { c1: '#4c354f', c2: '#312034', foil: '#e8c89a' }, // Violet Umber ("堇")
    { c1: '#724927', c2: '#4c2f17', foil: '#f1d49e' }, // Ochre Russet
    { c1: '#264346', c2: '#172b2d', foil: '#dfcb9d' }, // Prussian Teal
    { c1: '#4e3a2f', c2: '#33241d', foil: '#e7c995' }  // Walnut Cocoa
  ]

  const BOOK_HEIGHTS = [182, 172, 186, 176, 180, 170, 184, 174, 182, 168, 178]

  const escapeHTML = s =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')

  const reduceMotion = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function normalizeOriginRect(originRect, originType) {
    const vw = window.innerWidth || 1280
    const vh = window.innerHeight || 768
    if (
      originRect &&
      Number.isFinite(originRect.left) &&
      Number.isFinite(originRect.top) &&
      originRect.width > 0 &&
      originRect.height > 0
    ) {
      return {
        left: originRect.left,
        top: originRect.top,
        width: originRect.width,
        height: originRect.height
      }
    }
    if (originType === 'latest') {
      return { left: vw * 0.44, top: vh * 0.48, width: 150, height: 64 }
    }
    if (originType === 'random') {
      return { left: vw * 0.6, top: vh * 0.69, width: 140, height: 86 }
    }
    if (originType === 'shelf') {
      return { left: vw * 0.22, top: vh * 0.34, width: 112, height: 178 }
    }
    return { left: vw * 0.5 - 72, top: vh * 0.74, width: 144, height: 92 }
  }

  function computeOriginPose(originRect, originType) {
    const vw = window.innerWidth || 1280
    const vh = window.innerHeight || 768
    const rect = normalizeOriginRect(originRect, originType)
    const ox = rect.left + rect.width * 0.5
    const oy = rect.top + rect.height * 0.5
    const dx = ox - vw * 0.5
    const dy = oy - vh * 0.5
    const bookW = vw <= 660 ? 228 : 304
    const bookH = vw <= 660 ? 320 : 422
    const rawScale = Math.max(rect.width / bookW, rect.height / bookH)
    const scale = Math.min(0.68, Math.max(0.28, rawScale || 0.42))

    if (originType === 'latest') {
      return { dx, dy, scale, rx: 58, ry: -8, rz: -15 }
    }
    if (originType === 'random') {
      return { dx, dy, scale, rx: 50, ry: 14, rz: 19 }
    }
    if (originType === 'shelf') {
      return { dx, dy, scale, rx: 6, ry: -58, rz: -2 }
    }
    return { dx, dy, scale, rx: 46, ry: -6, rz: -8 }
  }

  function resolveBinding(index, originType, spineColor) {
    if (spineColor) {
      if (typeof spineColor === 'object' && spineColor.c1) {
        return {
          c1: spineColor.c1,
          c2: spineColor.c2 || spineColor.c1,
          foil: spineColor.foil || '#ebd09c',
          gilt: Boolean(spineColor.gilt),
          emblem: '✳'
        }
      }
      if (typeof spineColor === 'string') {
        return {
          c1: spineColor,
          c2: `color-mix(in srgb, ${spineColor} 68%, #090605 32%)`,
          foil: '#ebd09c',
          gilt: false,
          emblem: '✳'
        }
      }
    }
    if (originType === 'latest') {
      return {
        c1: '#7d4a27',
        c2: '#532e16',
        foil: '#f1d5a2',
        gilt: false,
        emblem: '✒'
      }
    }
    if (originType === 'random') {
      return {
        c1: '#242e46',
        c2: '#151b2b',
        foil: '#edd19a',
        gilt: true,
        emblem: '✳'
      }
    }
    const p = SHELF_PALETTES[index % SHELF_PALETTES.length]
    return { c1: p.c1, c2: p.c2, foil: p.foil, gilt: false, emblem: '✳' }
  }

  function highlightMatch(text, query) {
    if (!query) return escapeHTML(text)
    const lower = text.toLowerCase()
    const q = query.toLowerCase()
    const idx = lower.indexOf(q)
    if (idx < 0) return escapeHTML(text)
    return (
      escapeHTML(text.slice(0, idx)) +
      '<mark>' +
      escapeHTML(text.slice(idx, idx + query.length)) +
      '</mark>' +
      escapeHTML(text.slice(idx + query.length))
    )
  }

  window.createBookExperience = function ({
    records,
    player: defaultPlayer,
    onSoundChange,
    onToggleMusic: defaultToggleMusic,
    onClose: defaultOnClose
  } = {}) {
    const getRecords = () => records || window.library || []

    // Clean up any previous mount or legacy duplicate IDs in closed <dialog id="reader">
    document.getElementById('book-stage')?.remove()
    document.querySelector('#reader #readMusic')?.removeAttribute('id')

    const stage = document.createElement('div')
    stage.id = 'book-stage'
    stage.className = 'book-stage'
    stage.hidden = true
    stage.innerHTML = `
      <div class="book-backdrop"></div>

      <div class="shelf-rig" hidden role="dialog" aria-modal="true" aria-label="阁楼书架与藏书目录">
        <div class="catalog-card">
          <div class="catalog-pin" aria-hidden="true"></div>
          <div class="catalog-head">
            <span class="catalog-kicker">SUMiRE　/　阁楼藏书目录</span>
            <div class="catalog-meta">
              <span class="catalog-count"></span>
              <button type="button" class="catalog-close" aria-label="收起书架">收起书架 ×</button>
            </div>
          </div>
          <div class="catalog-input-row">
            <span class="catalog-search-mark" aria-hidden="true">⌕</span>
            <input id="query" type="search" placeholder="翻找书脊与正文…" aria-label="翻找书脊与正文" autocomplete="off">
          </div>
          <div class="catalog-snippets" hidden></div>
          <div class="catalog-punch" aria-hidden="true"></div>
        </div>

        <div class="bookcase">
          <div class="shelf-tier" data-tier-wrap="0">
            <div class="shelf-books" data-tier="0"></div>
            <div class="wood-ledge"><span class="brass-plate">Ⅰ · 近期手记</span></div>
          </div>
          <div class="shelf-tier" data-tier-wrap="1">
            <div class="shelf-books" data-tier="1"></div>
            <div class="wood-ledge"><span class="brass-plate">Ⅱ · 往日旧卷</span></div>
          </div>
          <div class="shelf-empty" hidden>书架间暂未寻得这一卷，换个词再翻翻看。</div>
        </div>
      </div>

      <div class="flight-rig" aria-hidden="true" hidden>
        <div class="book-3d">
          <div class="book-3d-shadow"></div>
          <div class="book-3d-back"></div>
          <div class="book-3d-pageblock">
            <div class="book-3d-flyleaf">
              <span class="flyleaf-kicker"></span>
              <strong class="flyleaf-title"></strong>
            </div>
            <div class="book-3d-edge-right"></div>
            <div class="book-3d-edge-bottom"></div>
            <div class="book-3d-edge-top"></div>
          </div>
          <div class="book-3d-spine">
            <span class="spine-band"></span>
            <span class="spine-stamp">SUMiRE</span>
            <span class="spine-band"></span>
          </div>
          <div class="book-3d-cover">
            <div class="cover-front">
              <div class="cover-frame">
                <span class="cover-emblem">✳</span>
                <span class="cover-date"></span>
                <span class="cover-title-card"><strong class="cover-title"></strong></span>
                <span class="cover-foot">ATELIER · SUMiRE</span>
              </div>
            </div>
            <div class="cover-inside">
              <div class="ex-libris">
                <span>EX LIBRIS</span>
                <strong>SUMiRE</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="folio" class="folio" role="dialog" aria-modal="true" aria-label="文章手记" hidden>
        <div class="folio-board">
          <div class="folio-stack-left" aria-hidden="true"></div>
          <div class="folio-sheet">
            <div class="folio-grain" aria-hidden="true"></div>
            <div class="folio-gutter" aria-hidden="true">
              <i class="stitch s1"></i>
              <i class="stitch s2"></i>
              <i class="stitch s3"></i>
            </div>
            <progress class="folio-progress" value="0" max="1" aria-label="阅读进度"></progress>
            <div class="folio-margin-top">
              <button type="button" class="folio-ribbon-close" aria-label="合书放回">
                <span class="ribbon-text">← 合书放回</span>
              </button>
              <div class="folio-running-title" aria-hidden="true"></div>
              <div class="folio-controls">
                <button type="button" id="readMusic" class="folio-ctrl folio-music" hidden>暂停音乐</button>
                <button type="button" class="folio-ctrl" data-act="smaller" aria-label="缩小字号" title="缩小字号">A−</button>
                <button type="button" class="folio-ctrl" data-act="larger" aria-label="放大字号" title="放大字号">A＋</button>
                <button type="button" class="folio-ctrl folio-ink-btn" data-act="ink" aria-label="切换夜读">夜读</button>
              </div>
            </div>
            <div class="folio-scroll" tabindex="0">
              <article></article>
            </div>
            <div class="folio-turn-layer" aria-hidden="true" hidden>
              <div class="folio-turn-under-shadow"></div>
              <div class="folio-turn-sheet">
                <div class="turn-face turn-front">
                  <div class="turn-kicker"></div>
                  <div class="turn-title"></div>
                  <div class="turn-excerpt"></div>
                </div>
                <div class="turn-face turn-back">
                  <div class="turn-back-watermark">SUMiRE · 阁楼手记</div>
                </div>
              </div>
            </div>
          </div>
          <div class="folio-stack-right" aria-hidden="true"></div>
          <div class="folio-stack-bottom" aria-hidden="true"></div>
        </div>
      </div>
    `
    document.body.appendChild(stage)

    // Element references
    const backdrop = stage.querySelector('.book-backdrop')
    const shelfRig = stage.querySelector('.shelf-rig')
    const catalogCount = stage.querySelector('.catalog-count')
    const catalogCloseBtn = stage.querySelector('.catalog-close')
    const queryInput = stage.querySelector('#query')
    const snippetsBox = stage.querySelector('.catalog-snippets')
    const tier0Wrap = stage.querySelector('[data-tier-wrap="0"]')
    const tier1Wrap = stage.querySelector('[data-tier-wrap="1"]')
    const tier0Box = stage.querySelector('[data-tier="0"]')
    const tier1Box = stage.querySelector('[data-tier="1"]')
    const shelfEmpty = stage.querySelector('.shelf-empty')

    const flightRig = stage.querySelector('.flight-rig')
    const book3d = stage.querySelector('.book-3d')
    const book3dCover = stage.querySelector('.book-3d-cover')
    const coverEmblem = stage.querySelector('.cover-emblem')
    const coverDate = stage.querySelector('.cover-date')
    const coverTitle = stage.querySelector('.cover-title')
    const flyleafKicker = stage.querySelector('.flyleaf-kicker')
    const flyleafTitle = stage.querySelector('.flyleaf-title')

    const folio = stage.querySelector('#folio')
    const folioProgress = stage.querySelector('.folio-progress')
    const folioCloseBtn = stage.querySelector('.folio-ribbon-close')
    const runningTitle = stage.querySelector('.folio-running-title')
    const readMusicBtn = stage.querySelector('#readMusic')
    const inkBtn = stage.querySelector('.folio-ink-btn')
    const folioScroll = stage.querySelector('.folio-scroll')
    const article = folio.querySelector('article')

    const turnLayer = stage.querySelector('.folio-turn-layer')
    const turnUnderShadow = stage.querySelector('.folio-turn-under-shadow')
    const turnSheet = stage.querySelector('.folio-turn-sheet')
    const turnKicker = stage.querySelector('.turn-kicker')
    const turnTitle = stage.querySelector('.turn-title')
    const turnExcerpt = stage.querySelector('.turn-excerpt')

    // Internal state
    let state = 'idle' // 'idle' | 'book' | 'shelf'
    let currentIndex = 0
    let fontSize = 18
    let nightMode = false
    let opId = 0
    let timers = []
    let activeAnims = []
    let lastPose = computeOriginPose(null, 'latest')
    let activePlayer = defaultPlayer
    let activeToggleMusic = defaultToggleMusic
    let activeOnClose = null

    function scheduleTimer(fn, ms) {
      const id = setTimeout(fn, ms)
      timers.push(id)
      return id
    }

    function stopMotion() {
      for (const id of timers) clearTimeout(id)
      timers = []
      for (const anim of activeAnims) {
        try {
          anim.cancel()
        } catch {}
      }
      activeAnims = []
      turnLayer.hidden = true
      folio.style.pointerEvents = ''
    }

    function trackAnim(el, keyframes, options) {
      if (!el || typeof el.animate !== 'function') return null
      const anim = el.animate(keyframes, options)
      activeAnims.push(anim)
      return anim
    }

    function applyBindingStyle(binding) {
      stage.style.setProperty('--book-cloth', binding.c1)
      stage.style.setProperty('--book-cloth-dark', binding.c2)
      stage.style.setProperty('--book-foil', binding.foil)
      book3d.classList.toggle('is-gilt', Boolean(binding.gilt))
      coverEmblem.textContent = binding.emblem || '✳'
    }

    function populate3DBook(post) {
      const dateLabel = String(post.date || '').replaceAll('-', ' · ')
      coverDate.textContent = dateLabel
      coverTitle.textContent = post.title || ''
      flyleafKicker.textContent = 'SUMiRE　/　' + dateLabel
      flyleafTitle.textContent = post.title || ''
    }

    function updateProgress() {
      const max = Math.max(1, folioScroll.scrollHeight - folioScroll.clientHeight)
      folioProgress.value = Math.min(1, Math.max(0, folioScroll.scrollTop / max))
    }

    function syncSound() {
      const playing = Boolean(activePlayer && typeof activePlayer.playing === 'function' && activePlayer.playing())
      readMusicBtn.toggleAttribute('hidden', !playing)
    }

    function renderArticle(index) {
      const items = getRecords()
      const p = items[index]
      if (!p) return
      const total = items.length
      const nextIdx = (index + 1) % total
      const prevIdx = (index - 1 + total) % total
      const nextPost = items[nextIdx]
      const prevPost = items[prevIdx]
      const volNo = String(index + 1).padStart(2, '0')
      const totalNo = String(total).padStart(2, '0')
      const dateDot = String(p.date || '').replaceAll('-', ' · ')

      runningTitle.textContent = `SUMiRE · 第 ${volNo} / ${totalNo} 卷`
      article.style.setProperty('--size', fontSize + 'px')
      article.innerHTML =
        `<div class="kicker">SUMiRE　/　${escapeHTML(dateDot)}</div>` +
        `<h1>${escapeHTML(p.title)}</h1>` +
        `<div class="original${p.edition ? ' dispatch' : ''}">${p.html}</div>` +
        `<div class="folio-colophon">` +
        `<div class="colophon-ornament" aria-hidden="true">───　✳　───</div>` +
        `<div class="colophon-meta">` +
        `<span>阁楼藏书 · 第 ${volNo} / ${totalNo} 卷</span>` +
        `<a href="../${encodeURI(p.path)}" target="_blank" rel="noopener">${p.edition ? '文章直达' : '旧站原文'} ↗</a>` +
        `</div>` +
        `<div class="colophon-nav">` +
        (total > 1
          ? `<button type="button" class="colophon-turn is-prev" data-turn="prev">` +
            `<small>← 上一篇</small>` +
            `<span>${escapeHTML(prevPost.title)}</span>` +
            `</button>` +
            `<button type="button" id="next" class="colophon-turn is-next" data-turn="next">` +
            `<small>继续读 →</small>` +
            `<span>继续读 · ${escapeHTML(nextPost.title)}</span>` +
            `</button>`
          : '') +
        `</div>` +
        `</div>`

      article.querySelectorAll('img').forEach(img => {
        img.onerror = () => {
          const link = document.createElement('a')
          link.className = 'broken-img-link'
          link.href = img.src
          link.target = '_blank'
          link.rel = 'noreferrer'
          link.textContent = '查看原图 · ' + img.alt + ' ↗'
          img.replaceWith(link)
        }
      })

      folioScroll.scrollTop = 0
      updateProgress()
      syncSound()
      document.title = p.title + ' · SUMiRE'
    }

    // 3D Page Sheet Flip when switching posts while already reading
    function flipTo(nextIndex, explicitDir) {
      const items = getRecords()
      if (!items.length) return
      const idx = ((Number(nextIndex) % items.length) + items.length) % items.length
      if (idx === currentIndex) {
        folioScroll.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' })
        return
      }

      const myOp = ++opId
      stopMotion()

      const outgoing = items[currentIndex]
      const incoming = items[idx]
      const forward =
        typeof explicitDir === 'number'
          ? explicitDir >= 0
          : idx === (currentIndex + 1) % items.length || idx > currentIndex

      currentIndex = idx
      applyBindingStyle(resolveBinding(idx, 'shelf'))
      populate3DBook(incoming)
      renderArticle(idx)

      folio.hidden = false
      folio.classList.remove('is-lifting')
      folio.classList.add('is-open')
      flightRig.hidden = true

      if (reduceMotion() || typeof turnSheet.animate !== 'function') {
        folioScroll.focus({ preventScroll: true })
        return
      }

      const sheetPost = forward ? outgoing : incoming
      turnKicker.textContent = 'SUMiRE　/　' + String(sheetPost?.date || '').replaceAll('-', ' · ')
      turnTitle.textContent = sheetPost?.title || ''
      turnExcerpt.textContent = String(sheetPost?.text || '').slice(0, 340)

      turnLayer.hidden = false

      if (forward) {
        trackAnim(
          turnSheet,
          [
            { transform: 'rotateY(0deg)' },
            { transform: 'rotateY(-92deg)', offset: 0.52 },
            { transform: 'rotateY(-174deg)' }
          ],
          { duration: 470, easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)', fill: 'forwards' }
        )
        trackAnim(
          turnUnderShadow,
          [
            { opacity: 0.72, transform: 'translateX(0%)' },
            { opacity: 0.35, transform: 'translateX(-12%)', offset: 0.6 },
            { opacity: 0, transform: 'translateX(-28%)' }
          ],
          { duration: 470, easing: 'ease-out', fill: 'forwards' }
        )
      } else {
        trackAnim(
          turnSheet,
          [
            { transform: 'rotateY(-174deg)' },
            { transform: 'rotateY(-84deg)', offset: 0.48 },
            { transform: 'rotateY(0deg)' }
          ],
          { duration: 450, easing: 'cubic-bezier(0.24, 0.88, 0.3, 1)', fill: 'forwards' }
        )
        trackAnim(
          turnUnderShadow,
          [
            { opacity: 0, transform: 'translateX(-25%)' },
            { opacity: 0.5, transform: 'translateX(-8%)', offset: 0.55 },
            { opacity: 0, transform: 'translateX(0%)' }
          ],
          { duration: 450, easing: 'ease-in-out', fill: 'forwards' }
        )
      }

      scheduleTimer(() => {
        if (myOp !== opId) return
        turnLayer.hidden = true
        folioScroll.focus({ preventScroll: true })
      }, 480)
    }

    function openPost(index, options = {}) {
      const items = getRecords()
      if (!items.length) return
      const idx = ((Number(index) % items.length) + items.length) % items.length

      if (options.player) activePlayer = options.player
      if (options.onToggleMusic) activeToggleMusic = options.onToggleMusic
      if (options.onClose) activeOnClose = options.onClose

      // If already holding the open book, perform a 3D page-sheet turn!
      if (state === 'book') {
        flipTo(idx, options.direction)
        return
      }

      const wasShelf = state === 'shelf'
      const myOp = ++opId
      stopMotion()

      state = 'book'
      currentIndex = idx
      const originType = options.originType || 'latest'
      const binding = resolveBinding(idx, originType, options.spineColor)
      const pose = computeOriginPose(options.originRect, originType)
      lastPose = pose

      applyBindingStyle(binding)
      populate3DBook(items[idx])

      // Synchronously mount #folio & render article at t=0ms for immediate DOM fidelity
      stage.hidden = false
      stage.classList.remove('is-closing')
      folio.hidden = false
      renderArticle(idx)

      if (reduceMotion() || typeof book3d.animate !== 'function') {
        shelfRig.hidden = true
        flightRig.hidden = true
        stage.classList.add('is-active')
        folio.classList.remove('is-lifting')
        folio.classList.add('is-open')
        folioScroll.focus({ preventScroll: true })
        return
      }

      // If transitioning from the wooden shelf, fade out shelf without dropping backdrop blur
      if (wasShelf && !shelfRig.hidden) {
        trackAnim(
          shelfRig,
          [
            { opacity: 1, transform: 'scale(1) translateY(0)' },
            { opacity: 0, transform: 'scale(0.96) translateY(12px)' }
          ],
          { duration: 190, easing: 'ease-out', fill: 'forwards' }
        )
        scheduleTimer(() => {
          if (myOp !== opId) return
          shelfRig.hidden = true
        }, 195)
      } else {
        shelfRig.hidden = true
      }

      requestAnimationFrame(() => {
        if (myOp !== opId) return
        stage.classList.add('is-active')
      })

      // Phase 1 (~420ms): 3D Hardcover lifts from originRect and floats upright into hands
      folio.classList.remove('is-open')
      folio.classList.add('is-lifting')
      flightRig.hidden = false
      book3dCover.style.transform = 'translateZ(15px) rotateY(0deg)'

      const startTransform =
        `translate3d(${pose.dx.toFixed(1)}px, ${pose.dy.toFixed(1)}px, -135px) ` +
        `scale(${pose.scale.toFixed(3)}) ` +
        `rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg)`
      const midTransform =
        `translate3d(${(pose.dx * 0.24).toFixed(1)}px, ${(pose.dy * 0.22 - 26).toFixed(1)}px, 38px) ` +
        `scale(${((pose.scale + 1) * 0.53).toFixed(3)}) ` +
        `rotateX(${(pose.rx * 0.3).toFixed(1)}deg) rotateY(${(pose.ry * 0.28 - 10).toFixed(1)}deg) rotateZ(${(pose.rz * 0.2).toFixed(1)}deg)`
      const handsTransform =
        `translate3d(0px, 0px, 0px) scale(1) rotateX(7deg) rotateY(-11deg) rotateZ(0deg)`

      trackAnim(
        book3d,
        [
          { transform: startTransform, opacity: 0.8 },
          { transform: midTransform, opacity: 1, offset: 0.58 },
          { transform: handsTransform, opacity: 1 }
        ],
        { duration: 420, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)', fill: 'forwards' }
      )

      // Phase 2 (~380ms): Front cover swings open -165deg while #folio unfolds into bound volume
      scheduleTimer(() => {
        if (myOp !== opId) return

        trackAnim(
          book3dCover,
          [
            { transform: 'translateZ(15px) rotateY(0deg)' },
            { transform: 'translateZ(15px) rotateY(-165deg)' }
          ],
          { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        )

        trackAnim(
          book3d,
          [
            { transform: handsTransform, opacity: 1 },
            { transform: 'translate3d(42px, 0px, 28px) scale(1.14) rotateX(3deg) rotateY(-3deg)', opacity: 0.92, offset: 0.42 },
            { transform: 'translate3d(68px, 0px, 44px) scale(1.24) rotateX(0deg) rotateY(0deg)', opacity: 0 }
          ],
          { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        )

        folio.classList.remove('is-lifting')
        folio.classList.add('is-open')
        trackAnim(
          folio,
          [
            { opacity: 0, transform: 'scale(0.86) rotateX(6deg) translateY(12px)' },
            { opacity: 1, transform: 'scale(1) rotateX(0deg) translateY(0px)' }
          ],
          { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        )
      }, 410)

      scheduleTimer(() => {
        if (myOp !== opId) return
        flightRig.hidden = true
        folioScroll.focus({ preventScroll: true })
      }, 800)
    }

    // Build & filter physical spines on the 2 wooden shelf ledges + snippet slips
    function renderShelf(rawQuery) {
      const items = getRecords()
      const q = String(rawQuery || '').trim()
      const qLower = q.toLowerCase()

      const matched = []
      items.forEach((p, i) => {
        const titleStr = String(p.title || '')
        const textStr = String(p.text || '')
        const titleHit = !qLower || titleStr.toLowerCase().includes(qLower)
        const textPos = qLower ? textStr.toLowerCase().indexOf(qLower) : -1
        if (!titleHit && textPos < 0) return
        matched.push({ post: p, index: i, textPos })
      })

      catalogCount.textContent = qLower
        ? `寻得 ${matched.length} 册`
        : `共 ${items.length} 册`

      // Render matching text snippet slips on the cream catalog card when searching
      if (qLower && matched.length > 0) {
        const slips = matched.slice(0, 5).map(({ post, index, textPos }) => {
          const rawSnippet =
            textPos >= 0
              ? '…' + post.text.slice(Math.max(0, textPos - 14), textPos + 34).replace(/\s+/g, ' ') + '…'
              : post.text.slice(0, 42).replace(/\s+/g, ' ') + '…'
          return (
            `<button type="button" class="snippet-slip" data-pick="${index}">` +
            `<span class="snippet-text"><strong>${highlightMatch(post.title, q)}</strong>${highlightMatch(rawSnippet, q)}</span>` +
            `<span class="snippet-date">${escapeHTML(String(post.date || '').slice(0, 7).replace('-', '.'))}</span>` +
            `</button>`
          )
        })
        snippetsBox.innerHTML = slips.join('')
        snippetsBox.hidden = false
      } else {
        snippetsBox.innerHTML = ''
        snippetsBox.hidden = true
      }

      if (matched.length === 0) {
        tier0Box.innerHTML = ''
        tier1Box.innerHTML = ''
        tier0Wrap.hidden = true
        tier1Wrap.hidden = true
        shelfEmpty.hidden = false
        return
      }

      shelfEmpty.hidden = true

      const splitAt = matched.length <= 4 ? matched.length : Math.ceil(matched.length / 2)
      const upper = matched.slice(0, splitAt)
      const lower = matched.slice(splitAt)

      function buildRowHTML(entries) {
        if (!entries.length) return ''
        const booksHTML = entries
          .map(({ post, index }) => {
            const pal = SHELF_PALETTES[index % SHELF_PALETTES.length]
            const h = BOOK_HEIGHTS[index % BOOK_HEIGHTS.length]
            const ym = String(post.date || '').slice(0, 7).replace('-', '.')
            const no = 'No.' + String(index + 1).padStart(2, '0')
            return (
              `<button type="button" class="shelf-book" data-book-idx="${index}" ` +
              `style="--spine-c1:${pal.c1};--spine-c2:${pal.c2};--spine-foil:${pal.foil};--book-h:${h}px" ` +
              `aria-label="${escapeHTML(post.title)} · ${escapeHTML(post.date)}">` +
              `<span class="shelf-book-top"><span>${escapeHTML(ym)}</span><span>✳</span></span>` +
              `<span class="shelf-book-label"><span class="shelf-book-label-text">${highlightMatch(post.title, q)}</span></span>` +
              `<span class="shelf-book-foot">${no}</span>` +
              `</button>`
            )
          })
          .join('')
        const bookend = entries.length < 5 ? '<span class="shelf-bookend" aria-hidden="true"></span>' : ''
        return booksHTML + bookend
      }

      tier0Wrap.hidden = false
      tier0Box.innerHTML = buildRowHTML(upper)

      if (lower.length > 0) {
        tier1Wrap.hidden = false
        tier1Box.innerHTML = buildRowHTML(lower)
      } else {
        tier1Box.innerHTML = ''
        tier1Wrap.hidden = true
      }
    }

    function pickBookFromShelf(index) {
      const spineBtn = shelfRig.querySelector(`.shelf-book[data-book-idx="${index}"]`)
      const rect = spineBtn ? spineBtn.getBoundingClientRect() : null
      const pal = SHELF_PALETTES[index % SHELF_PALETTES.length]
      openPost(index, {
        originRect: rect,
        originType: 'shelf',
        spineColor: pal
      })
    }

    function openShelf({ focusSearch = false, originRect, onClose: callOnClose } = {}) {
      const myOp = ++opId
      stopMotion()

      if (callOnClose) activeOnClose = callOnClose
      // Avoid duplicate #query if legacy drawer had one rendered
      document.querySelector('#drawer #query')?.removeAttribute('id')

      state = 'shelf'
      if (originRect) lastPose = computeOriginPose(originRect, 'shelf')

      folio.hidden = true
      folio.classList.remove('is-open', 'is-lifting')
      flightRig.hidden = true
      article.innerHTML = ''

      stage.hidden = false
      stage.classList.remove('is-closing')
      shelfRig.hidden = false

      queryInput.value = ''
      renderShelf('')
      document.title = (focusSearch ? '搜索' : '书架') + ' · SUMiRE'

      if (reduceMotion() || typeof shelfRig.animate !== 'function') {
        stage.classList.add('is-active')
        if (focusSearch) queryInput.focus({ preventScroll: true })
        return
      }

      requestAnimationFrame(() => {
        if (myOp !== opId) return
        stage.classList.add('is-active')
      })

      trackAnim(
        shelfRig,
        [
          { opacity: 0, transform: 'translateY(18px) scale(0.97)' },
          { opacity: 1, transform: 'translateY(0px) scale(1)' }
        ],
        { duration: 300, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)', fill: 'forwards' }
      )

      if (focusSearch) {
        queryInput.focus({ preventScroll: true })
        scheduleTimer(() => {
          if (myOp === opId && state === 'shelf') queryInput.focus({ preventScroll: true })
        }, 60)
      }
    }

    function close() {
      if (state === 'idle') return
      const wasState = state
      const perCallClose = activeOnClose
      state = 'idle'
      activeOnClose = null

      const myOp = ++opId
      stopMotion()

      document.title = '阁楼 · SUMiRE'
      if (typeof defaultOnClose === 'function') defaultOnClose()
      if (typeof perCallClose === 'function' && perCallClose !== defaultOnClose) perCallClose()

      if (reduceMotion() || typeof book3d.animate !== 'function') {
        stage.classList.remove('is-active', 'is-closing')
        stage.hidden = true
        folio.hidden = true
        folio.classList.remove('is-open', 'is-lifting')
        shelfRig.hidden = true
        flightRig.hidden = true
        article.innerHTML = ''
        return
      }

      stage.classList.remove('is-active')
      stage.classList.add('is-closing')

      if (wasState === 'book') {
        const pose = lastPose || computeOriginPose(null, 'latest')
        folio.style.pointerEvents = 'none'
        trackAnim(
          folio,
          [
            { opacity: 1, transform: 'scale(1) rotateX(0deg)' },
            { opacity: 0, transform: 'scale(0.86) rotateX(7deg)' }
          ],
          { duration: 175, easing: 'ease-in', fill: 'forwards' }
        )

        flightRig.hidden = false
        const handsTransform =
          'translate3d(0px, 0px, 0px) scale(0.96) rotateX(7deg) rotateY(-11deg) rotateZ(0deg)'
        const endTransform =
          `translate3d(${pose.dx.toFixed(1)}px, ${pose.dy.toFixed(1)}px, -130px) ` +
          `scale(${pose.scale.toFixed(3)}) ` +
          `rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg)`

        trackAnim(
          book3dCover,
          [
            { transform: 'translateZ(15px) rotateY(-145deg)' },
            { transform: 'translateZ(15px) rotateY(0deg)' }
          ],
          { duration: 190, easing: 'cubic-bezier(0.32, 0, 0.2, 1)', fill: 'forwards' }
        )

        trackAnim(
          book3d,
          [
            { transform: handsTransform, opacity: 0.96 },
            { transform: endTransform, opacity: 0.08 }
          ],
          { duration: 330, easing: 'cubic-bezier(0.32, 0, 0.2, 1)', fill: 'forwards' }
        )

        scheduleTimer(() => {
          if (myOp !== opId) return
          folio.style.pointerEvents = ''
          folio.hidden = true
          folio.classList.remove('is-open', 'is-lifting')
          flightRig.hidden = true
          shelfRig.hidden = true
          stage.classList.remove('is-closing')
          stage.hidden = true
          article.innerHTML = ''
        }, 335)
      } else {
        trackAnim(
          shelfRig,
          [
            { opacity: 1, transform: 'translateY(0px) scale(1)' },
            { opacity: 0, transform: 'translateY(14px) scale(0.97)' }
          ],
          { duration: 240, easing: 'ease-in', fill: 'forwards' }
        )

        scheduleTimer(() => {
          if (myOp !== opId) return
          shelfRig.hidden = true
          folio.hidden = true
          flightRig.hidden = true
          stage.classList.remove('is-closing')
          stage.hidden = true
        }, 255)
      }
    }

    function isOpen() {
      return state !== 'idle'
    }

    // Event Wiring
    folioScroll.addEventListener('scroll', updateProgress, { passive: true })

    folioCloseBtn.addEventListener('click', () => close())
    catalogCloseBtn.addEventListener('click', () => close())

    // Backdrop click outside #folio board or shelf cards closes active view
    stage.addEventListener('click', e => {
      if (!isOpen()) return
      if (
        e.target === stage ||
        e.target === backdrop ||
        e.target === shelfRig
      ) {
        close()
      }
    })

    // Margin controls (A-, A+, Night parchment mode)
    folio.querySelector('.folio-controls').addEventListener('click', e => {
      const btn = e.target.closest('[data-act]')
      if (!btn) return
      const act = btn.dataset.act
      if (act === 'smaller') {
        fontSize = Math.max(15, fontSize - 1)
        article.style.setProperty('--size', fontSize + 'px')
        updateProgress()
      } else if (act === 'larger') {
        fontSize = Math.min(27, fontSize + 1)
        article.style.setProperty('--size', fontSize + 'px')
        updateProgress()
      } else if (act === 'ink') {
        nightMode = !nightMode
        folio.classList.toggle('night', nightMode)
        inkBtn.textContent = nightMode ? '日读' : '夜读'
      }
    })

    // Pause attic music directly from margin control (#readMusic)
    readMusicBtn.onclick = async () => {
      let pendingToggle = null
      if (typeof activeToggleMusic === 'function') {
        pendingToggle = activeToggleMusic()
      } else if (activePlayer && typeof activePlayer.playing === 'function' && activePlayer.playing()) {
        pendingToggle = activePlayer.toggle()
      }
      const flushSoundUI = () => {
        if (typeof onSoundChange === 'function') onSoundChange()
        const soundNav = document.getElementById('sound')
        if (soundNav && activePlayer && typeof activePlayer.playing === 'function') {
          soundNav.classList.toggle('on', Boolean(activePlayer.playing()))
        }
        syncSound()
      }
      flushSoundUI()
      if (pendingToggle) {
        await pendingToggle
        flushSoundUI()
      }
    }

    // Chapter page-turn triggers inside article colophon
    article.addEventListener('click', e => {
      const turnBtn = e.target.closest('[data-turn]')
      if (!turnBtn) return
      const items = getRecords()
      if (!items.length) return
      if (turnBtn.dataset.turn === 'next') {
        flipTo((currentIndex + 1) % items.length, 1)
      } else if (turnBtn.dataset.turn === 'prev') {
        flipTo((currentIndex - 1 + items.length) % items.length, -1)
      }
    })

    // Shelf search & spine selection
    queryInput.addEventListener('input', () => {
      renderShelf(queryInput.value)
    })

    queryInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) {
        const firstBook = shelfRig.querySelector('.shelf-book[data-book-idx]')
        if (firstBook) {
          e.preventDefault()
          pickBookFromShelf(Number(firstBook.dataset.bookIdx))
        }
      }
    })

    shelfRig.addEventListener('click', e => {
      const bookBtn = e.target.closest('.shelf-book[data-book-idx]')
      if (bookBtn) {
        pickBookFromShelf(Number(bookBtn.dataset.bookIdx))
        return
      }
      const slipBtn = e.target.closest('.snippet-slip[data-pick]')
      if (slipBtn) {
        pickBookFromShelf(Number(slipBtn.dataset.pick))
      }
    })

    // Global Escape handler (capture phase so search input doesn't swallow Esc and attic zoom isn't reset simultaneously)
    window.addEventListener(
      'keydown',
      e => {
        if (!isOpen()) return
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close()
        }
      },
      true
    )

    syncSound()

    return {
      openPost,
      openShelf,
      close,
      isOpen,
      syncSound
    }
  }
})()
