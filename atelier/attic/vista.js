// 3D Skylight Camera Dolly & Frontal Winter Study Window Vista.
// Artboard reference: 1586 x 992 (skylight quad: 868,229 -> 1161,263 -> 1274,448 -> 1002,413; mullion cross: 1069,329).
(function () {
  'use strict'

  const ART_W = 1586
  const ART_H = 992
  const MULLION_X = 1069
  const MULLION_Y = 329
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  function mulberry32(seed) {
    let a = seed >>> 0
    return function () {
      a |= 0
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  // Matches breeze.js 17-second organic attic wind gust signature.
  const pulse = (t, w) => Math.exp(-(t * t) / (w * w))
  function outdoorWind(t) {
    return (
      0.38 * Math.sin(t * 1.28) +
      0.22 * Math.sin(t * 2.41 + 0.7) +
      0.88 * pulse(((t + 16) % 17) - 2, 1.22) +
      0.72 * pulse(((t + 6) % 17) - 2, 1.68)
    )
  }

  function makeRadialSprite(size, stops) {
    const cv = document.createElement('canvas')
    cv.width = cv.height = size
    const c = cv.getContext('2d')
    const r = size / 2
    const g = c.createRadialGradient(r, r, 0, r, r, r)
    for (const [pos, col] of stops) g.addColorStop(pos, col)
    c.fillStyle = g
    c.fillRect(0, 0, size, size)
    return cv
  }

  // Pixel boundaries of the clear panes in each 1672 x 941 photograph.
  // Keep a few pixels of frost attached to the wood, outside the moving view.
  const night = { x: [0, 86, 817, 853, 1586, 1672], y: [0, 50, 431, 464, 843, 941] }
  const dusk = { x: [0, 58, 812, 860, 1619, 1672], y: [0, 48, 418, 456, 841, 941] }

  function daylight(now = new Date()) {
    const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
    const t = clamp(Math.min(h - 6, 19 - h), 0, 1)
    return t * t * (3 - 2 * t)
  }

  function layout(w, h) {
    // Keep the sash and latch proportions independent of landscape cropping.
    const unit = Math.min(h / 941, w / 1040)
    const side = Math.round(clamp(86 * unit, 26, w * .14))
    const top = Math.round(clamp(50 * unit, 20, h * .11))
    const sill = Math.round(clamp(98 * unit, 32, h * .17))
    const mx = Math.max(9, Math.round(18 * unit))
    const my = Math.max(8, Math.round(16 * unit))
    const cx = Math.round(w / 2), cy = Math.round(h * .475)
    return {
      x: [0, side, cx - mx, cx + mx, w - side, w],
      y: [0, top, cy - my, cy + my, h - sill, h],
      side, top, sill, travelX: mx * .64, travelY: my * .62
    }
  }

  function prepare(canvas, metrics, density) {
    canvas.width = Math.round(metrics.x[5] * density)
    canvas.height = Math.round(metrics.y[5] * density)
    const ctx = canvas.getContext('2d')
    ctx.scale(canvas.width / metrics.x[5], canvas.height / metrics.y[5])
    ctx.imageSmoothingQuality = 'high'
    return ctx
  }

  function paintSash(canvas, image, metrics, density, src = night) {
    const ctx = prepare(canvas, metrics, density)
    const {x,y} = metrics
    // Preserve the joinery at each intersection. Only stretch the straight rails.
    for (let j=0; j<5; j++) for (let i=0; i<5; i++) {
      if ((i % 2) && (j % 2)) continue
      ctx.drawImage(image, src.x[i], src.y[j],
        src.x[i+1]-src.x[i], src.y[j+1]-src.y[j],
        x[i], y[j], x[i+1]-x[i]+.4, y[j+1]-y[j]+.4)
    }
  }

  function paintView(canvas, image, src, metrics, density) {
    const ctx = prepare(canvas, metrics, density)
    const {x,y} = metrics
    // Hide the four joins behind the crossbars even at maximum pointer travel.
    const px = Math.ceil(metrics.travelX + 2), py = Math.ceil(metrics.travelY + 2)
    for (const i of [1,3]) for (const j of [1,3]) {
      const dw = x[i+1]-x[i]+2*px, dh = y[j+1]-y[j]+2*py
      const sw = src.x[i+1]-src.x[i], sh = src.y[j+1]-src.y[j]
      const scale = Math.max(dw/sw, dh/sh)
      // Crop towards the valley on portrait displays.
      const sx = src.x[i]+(sw-dw/scale)*(i===1 ? .74 : .26)
      const sy = src.y[j]+(sh-dh/scale)*(j===1 ? .75 : .25)
      ctx.drawImage(image, sx, sy, dw/scale, dh/scale, x[i]-px, y[j]-py, dw, dh)
    }
  }


  window.createWindowVista = function ({ onExit } = {}) {
    let state = 'closed' // 'closed' | 'entering' | 'open' | 'exiting'
    let activeHome = null
    let activeCamera = null
    let activeStage = null

    let vistaEl = null
    let farEl = null
    let weatherCanvas = null
    let weatherCtx = null
    let frameCanvas = null

    let rafId = 0
    let stateTimer = 0
    let lastTime = 0
    let lastDayCheck = 0
    let vw = 0
    let vh = 0
    let dpr = 1
    let metrics = null
    // Damped head-tracking pointer coordinates in [-1, 1]
    let targetPX = 0
    let targetPY = 0
    let curPX = 0
    let curPY = 0
    let pointerActive = false
    let downPos = null

    // Pre-rendered soft snow & bokeh sprites for silky 60fps Canvas drawing
    const coolSnowSprite = makeRadialSprite(32, [
      [0, 'rgba(245, 251, 255, 0.95)'],
      [0.42, 'rgba(222, 240, 255, 0.58)'],
      [1, 'rgba(205, 230, 255, 0)']
    ])
    const warmSnowSprite = makeRadialSprite(32, [
      [0, 'rgba(255, 244, 224, 0.94)'],
      [0.45, 'rgba(255, 221, 176, 0.54)'],
      [1, 'rgba(255, 206, 148, 0)']
    ])
    const bokehSprite = makeRadialSprite(64, [
      [0, 'rgba(236, 246, 255, 0.24)'],
      [0.52, 'rgba(220, 238, 255, 0.15)'],
      [0.82, 'rgba(210, 232, 255, 0.04)'],
      [1, 'rgba(210, 232, 255, 0)']
    ])

    // 3-depth snowfall particle pools
    let farFlakes = []
    let midFlakes = []
    let bokehFlakes = []

    function initParticles(w, h) {
      const rand = mulberry32(77319)
      const margin = 60

      farFlakes = Array.from({ length: 140 }, () => ({
        x: -margin + rand() * (w + margin * 2),
        y: -margin + rand() * (h + margin * 2),
        r: 0.65 + rand() * 0.85,
        vy: 15 + rand() * 17,
        vx: -4 + rand() * 9,
        alpha: 0.24 + rand() * 0.36,
        phase: rand() * Math.PI * 2,
        freq: 0.55 + rand() * 0.8
      }))

      midFlakes = Array.from({ length: 110 }, () => ({
        x: -margin + rand() * (w + margin * 2),
        y: -margin + rand() * (h + margin * 2),
        r: 1.55 + rand() * 2.15,
        vy: 34 + rand() * 38,
        vx: -8 + rand() * 16,
        gustWeight: 0.65 + rand() * 0.75,
        alpha: 0.42 + rand() * 0.46,
        phase: rand() * Math.PI * 2,
        swirl: 0.8 + rand() * 1.4
      }))

      bokehFlakes = Array.from({ length: 28 }, () => ({
        x: -margin * 2 + rand() * (w + margin * 4),
        y: -margin * 2 + rand() * (h + margin * 4),
        r: 9 + Math.pow(rand(), 1.3) * 16,
        vy: 64 + rand() * 58,
        vx: -14 + rand() * 28,
        gustWeight: 1.05 + rand() * 0.65,
        alpha: 0.34 + rand() * 0.46,
        phase: rand() * Math.PI * 2
      }))
    }

    const views = [
      { name: 'aurora', src: night },
      { name: 'dusk', src: dusk }
    ]

    let selected

    function updateLight() {
      const day = daylight()
      const brightness = selected === views[1] ? .68 + .32 * day : 1 + .24 * day
      farEl.style.filter = 'brightness(' + brightness.toFixed(3) + ')'
    }

    function compose() {
      if (!metrics || state === 'closed') return
      const density = Math.min(dpr, 2200 / Math.max(vw,vh))
      const frame = views[0].failed ? views[1] : views[0]
      const view = selected.failed ? views.find(v => v.ready) : selected
      if (!frame.ready || !view?.ready) return
      paintView(farEl, view.image, view.src, metrics, density)
      paintSash(frameCanvas, frame.image, metrics, density, frame.src)
      vistaEl.dataset.view = view.name
      updateLight()
    }

    function rebuildStaticLayers() {
      if (!vistaEl) return
      const nw = window.innerWidth, nh = window.innerHeight
      const ndpr = Math.min(2, window.devicePixelRatio || 1)
      if (vw === nw && vh === nh && dpr === ndpr) return compose()
      vw = nw
      vh = nh
      dpr = ndpr
      weatherCanvas.width = Math.max(1, Math.round(vw * dpr))
      weatherCanvas.height = Math.max(1, Math.round(vh * dpr))
      metrics = layout(vw, vh)
      initParticles(vw, vh)
      compose()
    }

    function isOuterWoodHit(x, y) {
      const pad = 5
      return x <= metrics.side + pad || x >= vw - metrics.side - pad ||
        y <= metrics.top + pad || y >= vh - metrics.sill - pad
    }

    function ensureDOM(homeEl) {
      if (vistaEl) return
      vistaEl = document.createElement('div')
      vistaEl.id = 'vista'
      vistaEl.setAttribute('role', 'region')
      vistaEl.setAttribute('aria-label', '窗外雪景')
      vistaEl.hidden = true
      farEl = document.createElement('canvas')
      farEl.className = 'vista-far'
      weatherCanvas = document.createElement('canvas')
      weatherCanvas.className = 'vista-weather'
      weatherCtx = weatherCanvas.getContext('2d')
      frameCanvas = document.createElement('canvas')
      frameCanvas.className = 'vista-frame'
      vistaEl.append(farEl, weatherCanvas, frameCanvas)
      homeEl.appendChild(vistaEl)

      vistaEl.addEventListener('pointermove', e => {
        if (state !== 'entering' && state !== 'open') return
        pointerActive = true
        targetPX = clamp((e.clientX / Math.max(1, vw) - 0.5) * 2, -1, 1)
        targetPY = clamp((e.clientY / Math.max(1, vh) - 0.5) * 2, -1, 1)
        if (isOuterWoodHit(e.clientX, e.clientY)) vistaEl.dataset.edge = '1'
        else delete vistaEl.dataset.edge
      })

      vistaEl.addEventListener('pointerleave', () => {
        pointerActive = false
        targetPX = 0
        targetPY = 0
        delete vistaEl.dataset.edge
      })

      vistaEl.addEventListener('pointerdown', e => {
        if (e.button !== 0) return
        downPos = { x: e.clientX, y: e.clientY }
      })

      const clearTouchTilt = e => {
        if (e.pointerType !== 'mouse') {
          pointerActive = false
          targetPX = 0
          targetPY = 0
          delete vistaEl.dataset.edge
        }
      }
      vistaEl.addEventListener('pointerup', clearTouchTilt)
      vistaEl.addEventListener('pointercancel', clearTouchTilt)

      vistaEl.addEventListener('click', e => {
        if (state !== 'entering' && state !== 'open') return
        if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 9) return
        if (isOuterWoodHit(e.clientX, e.clientY)) exit()
      })

      vistaEl.addEventListener('dblclick', e => {
        if (state !== 'entering' && state !== 'open') return
        e.preventDefault()
        exit()
      })
    }

    function loadView(v) {
      if (v.image) return
      v.image = new Image()
      v.image.onload = () => {
        v.ready = true
        compose()
      }
      v.image.onerror = () => {
        v.failed = true
        const fallback = views.find(other => !other.failed)
        if (fallback) {
          loadView(fallback)
          compose()
        } else {
          vistaEl.style.background = 'center / cover url("attic/vista.jpg")'
        }
      }
      v.image.src = 'attic/' + v.name + '.webp'
    }

    function paintFrame(now) {
      if (state === 'closed') {
        rafId = 0
        return
      }

      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016
      lastTime = now
      const t = now / 1000

      // Gentle ambient breath drift when pointer is idle; disabled under reduced motion.
      const idleX = reduce || pointerActive ? 0 : Math.sin(t * 0.34) * 0.06
      const idleY = reduce || pointerActive ? 0 : Math.cos(t * 0.27) * 0.045
      const goalX = reduce ? 0 : targetPX + idleX
      const goalY = reduce ? 0 : targetPY + idleY
      const damp = reduce ? 1 : 1 - Math.exp(-(dt * 1000) / 145)
      curPX += (goalX - curPX) * damp
      curPY += (goalY - curPY) * damp

      farEl.style.transform =
        'translate3d(' + (curPX * metrics.travelX).toFixed(2) + 'px,' + (curPY * metrics.travelY).toFixed(2) + 'px,0)'
      if (now - lastDayCheck > 15000) {
        lastDayCheck = now
        updateLight()
      }

      const c = weatherCtx
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, vw, vh)

      const gust = reduce ? 0.12 : outdoorWind(t)
      const motionScale = reduce ? 0.32 : 1

      // 1. Far drifting snow (~140 tiny high-altitude flakes)
      const farOffX = curPX * 11
      const farOffY = curPY * 8
      const farMargin = 28
      c.fillStyle = '#dcecff'
      for (const f of farFlakes) {
        f.y += f.vy * motionScale * dt
        f.x += (f.vx + gust * 14 + Math.sin(t * f.freq + f.phase) * 5) * motionScale * dt
        if (f.y > vh + farMargin) {
          f.y = -farMargin
          f.x = ((f.x + farMargin) % (vw + farMargin * 2)) - farMargin
        }
        if (f.x > vw + farMargin) f.x -= vw + farMargin * 2
        else if (f.x < -farMargin) f.x += vw + farMargin * 2

        c.globalAlpha = f.alpha
        c.beginPath()
        c.arc(f.x + farOffX, f.y + farOffY, f.r, 0, Math.PI * 2)
        c.fill()
      }

      // 2. Midground swirling snow (~110 soft flakes catching warm sill amber below & cool moonlight above)
      const midOffX = curPX * 4
      const midOffY = curPY * 3
      const midMargin = 42
      for (const f of midFlakes) {
        const eddy = Math.sin(t * f.swirl + f.phase + f.y * 0.012)
        const lift = reduce ? 0 : Math.max(0, gust - 0.55) * 14 * Math.cos(t * 2.1 + f.phase)
        f.y += (f.vy - lift) * motionScale * dt
        f.x += (f.vx + gust * 38 * f.gustWeight + eddy * 16) * motionScale * dt

        if (f.y > vh + midMargin) {
          f.y = -midMargin
          f.x = Math.random() * vw
        }
        if (f.x > vw + midMargin) f.x -= vw + midMargin * 2
        else if (f.x < -midMargin) f.x += vw + midMargin * 2

        const drawX = f.x + midOffX
        const drawY = f.y + midOffY
        const size = f.r * 3.1

        // Warm amber desk-lamp light spill catches flakes passing near the lower sill
        const lowerRatio = clamp((drawY - vh * 0.62) / (vh * 0.36), 0, 1)
        const lampProx = clamp(1 - Math.abs(drawX / Math.max(1, vw) - 0.32) * 1.45, 0.2, 1)
        const warmMix = lowerRatio * lampProx * 0.68

        c.globalAlpha = f.alpha * (1 - warmMix * 0.45)
        c.drawImage(coolSnowSprite, drawX - size * 0.5, drawY - size * 0.5, size, size)
        if (warmMix > 0.06) {
          c.globalAlpha = f.alpha * warmMix
          c.drawImage(warmSnowSprite, drawX - size * 0.55, drawY - size * 0.55, size * 1.1, size * 1.1)
        }
      }

      // 3. Interior glass presence: faint warm desk-lamp reflection & quiet breath condensation (screen blend)
      c.save()
      c.globalCompositeOperation = 'screen'
      const reflX = vw * 0.24 + curPX * 5.5
      const reflY = vh * 0.64 + curPY * 4
      const flicker = reduce ? 0 : Math.sin(t * 1.6) * 0.008 + Math.cos(t * 2.7) * 0.004
      const lampR = Math.min(vw, vh) * 0.34

      const lampGlow = c.createRadialGradient(reflX, reflY, 4, reflX, reflY, lampR)
      lampGlow.addColorStop(0, 'rgba(255, 192, 110,' + (0.072 + flicker).toFixed(4) + ')')
      lampGlow.addColorStop(0.35, 'rgba(255, 174, 84,' + (0.036 + flicker * 0.5).toFixed(4) + ')')
      lampGlow.addColorStop(1, 'rgba(255, 165, 72, 0)')
      c.fillStyle = lampGlow
      c.fillRect(reflX - lampR, reflY - lampR, lampR * 2, lampR * 2)

      // Subtle double-glazed virtual lampshade ghost reflection
      const shadeW = clamp(vw * 0.055, 36, 76)
      const shadeH = shadeW * 0.66
      c.globalAlpha = 0.034 + flicker * 0.8
      c.fillStyle = '#ffc980'
      for (const off of [0, 5]) {
        c.beginPath()
        c.moveTo(reflX - shadeW * 0.34 + off, reflY - shadeH * 0.5 + off * 0.6)
        c.lineTo(reflX + shadeW * 0.34 + off, reflY - shadeH * 0.5 + off * 0.6)
        c.lineTo(reflX + shadeW * 0.56 + off, reflY + shadeH * 0.5 + off * 0.6)
        c.lineTo(reflX - shadeW * 0.56 + off, reflY + shadeH * 0.5 + off * 0.6)
        c.closePath()
        c.fill()
      }

      // Faint warm moon-globe reflection in lower-right pane (matching scene.js globe at 1341,680)
      const globeX = vw * 0.79 + curPX * 5
      const globeY = vh * 0.74 + curPY * 3.5
      const globeR = Math.min(vw, vh) * 0.19
      const globeGlow = c.createRadialGradient(globeX, globeY, 2, globeX, globeY, globeR)
      globeGlow.addColorStop(0, 'rgba(255, 184, 88,' + (0.048 + (reduce ? 0 : Math.cos(t) * 0.008)).toFixed(4) + ')')
      globeGlow.addColorStop(1, 'rgba(255, 175, 65, 0)')
      c.globalAlpha = 1
      c.fillStyle = globeGlow
      c.fillRect(globeX - globeR, globeY - globeR, globeR * 2, globeR * 2)

      // Calm breathing condensation mist near lower-center glass above sill
      const breathWave = reduce ? 0.45 : 0.5 + 0.5 * Math.sin(t * 0.68)
      const breathX = vw * 0.49 - curPX * 8
      const breathY = vh * 0.82 - curPY * 5.5
      const breathRX = Math.min(vw * 0.24, 240)
      const breathRY = Math.min(vh * 0.13, 105)
      c.save()
      c.translate(breathX, breathY)
      c.scale(1, breathRY / Math.max(1, breathRX))
      const breath = c.createRadialGradient(0, 0, 4, 0, 0, breathRX)
      breath.addColorStop(0, 'rgba(220, 236, 255,' + (0.026 + breathWave * 0.036).toFixed(4) + ')')
      breath.addColorStop(0.58, 'rgba(210, 230, 252,' + (0.012 + breathWave * 0.016).toFixed(4) + ')')
      breath.addColorStop(1, 'rgba(210, 230, 252, 0)')
      c.fillStyle = breath
      c.fillRect(-breathRX, -breathRX, breathRX * 2, breathRX * 2)
      c.restore()
      c.restore()

      // 4. Foreground out-of-focus bokeh flakes (~28 large close flakes drifting outside the glass)
      const nearOffX = -curPX * 6.5
      const nearOffY = -curPY * 4.5
      const nearMargin = 65
      for (const f of bokehFlakes) {
        f.y += f.vy * motionScale * dt
        f.x += (f.vx + gust * 58 * f.gustWeight + Math.sin(t * 0.9 + f.phase) * 18) * motionScale * dt

        if (f.y > vh + nearMargin) {
          f.y = -nearMargin
          f.x = -nearMargin + Math.random() * (vw + nearMargin * 2)
        }
        if (f.x > vw + nearMargin) f.x -= vw + nearMargin * 2
        else if (f.x < -nearMargin) f.x += vw + nearMargin * 2

        const d = f.r * 2
        c.globalAlpha = f.alpha
        c.drawImage(bokehSprite, f.x + nearOffX - f.r, f.y + nearOffY - f.r, d, d)
      }

      c.globalAlpha = 1
      rafId = requestAnimationFrame(paintFrame)
    }

    function startLoop() {
      if (!rafId) {
        lastTime = 0
        rafId = requestAnimationFrame(paintFrame)
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      lastTime = 0
    }

    function computeCameraDolly(stageEl) {
      const w = window.innerWidth
      const h = window.innerHeight
      const persp = Math.max(1100, Math.round(Math.hypot(w, h) * 0.52))
      const rect = stageEl.getBoundingClientRect()

      // Skylight mullion cross center (1069, 329) in 1586 x 992 artboard
      const wx = rect.left + rect.width * (MULLION_X / ART_W)
      const wy = rect.top + rect.height * (MULLION_Y / ART_H)
      const targetX = w * 0.5
      const targetY = clamp(h * 0.47, h * 0.36, h * 0.52)

      // Projected skylight span after rotateX(38deg) rotateY(-36deg) rotateZ(22deg) is ~198 x 157 artboard units
      const projWinW = Math.max(80, rect.width * (198 / ART_W))
      const projWinH = Math.max(60, rect.height * (157 / ART_H))
      const pushScale = clamp(Math.max(w / projWinW, h / projWinH) * 1.05, 2.8, 7.6)

      const restTransform =
        'translate3d(0px, 0px, 0px) scale(1) perspective(' + persp + 'px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)'
      const dollyTransform =
        'translate3d(' + (targetX - wx).toFixed(1) + 'px, ' + (targetY - wy).toFixed(1) + 'px, 0px) ' +
        'scale(' + pushScale.toFixed(3) + ') ' +
        'perspective(' + persp + 'px) rotateX(38deg) rotateY(-36deg) rotateZ(22deg)'

      return { origin: wx.toFixed(1) + 'px ' + wy.toFixed(1) + 'px', restTransform, dollyTransform }
    }

    function resetCameraStyles(cam) {
      if (!cam) return
      cam.style.transition = ''
      cam.style.transform = ''
      cam.style.transformOrigin = ''
    }

    function enter({ stageEl, cameraEl, homeEl } = {}) {
      if (state === 'entering' || state === 'open') return

      clearTimeout(stateTimer)
      activeHome = homeEl || document.getElementById('home')
      activeStage = stageEl || document.getElementById('stage')
      activeCamera = cameraEl || document.getElementById('camera') || activeStage
      if (!activeHome || !activeStage) return

      const wasExiting = state === 'exiting'
      state = 'entering'

      ensureDOM(activeHome)
      // Lock the geography for this visit. Only the light drifts while watching.
      const now = new Date()
      const minute = now.getHours() * 60 + now.getMinutes()
      selected = minute >= 390 && minute < 1110 ? views[1] : views[0]
      loadView(views[0])
      loadView(selected)
      rebuildStaticLayers()

      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      activeHome.dataset.mode = 'vista'
      delete vistaEl.dataset.edge
      targetPX = 0
      targetPY = 0

      vistaEl.hidden = false
      startLoop()

      if (reduce) {
        resetCameraStyles(activeCamera)
        vistaEl.dataset.state = 'open'
        state = 'open'
        return
      }

      if (activeCamera && activeCamera !== activeStage) {
        if (!wasExiting) {
          resetCameraStyles(activeCamera)
          const rig = computeCameraDolly(activeStage)
          activeCamera._vistaRig = rig
          activeCamera.style.transition = 'none'
          activeCamera.style.transformOrigin = rig.origin
          activeCamera.style.transform = rig.restTransform
          void activeCamera.offsetWidth
        }
        const rig = activeCamera._vistaRig || computeCameraDolly(activeStage)
        activeCamera._vistaRig = rig
        activeCamera.style.transition = 'transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)'
        activeCamera.style.transform = rig.dollyTransform
      }

      if (!wasExiting) {
        delete vistaEl.dataset.state
        void vistaEl.offsetWidth
      }
      vistaEl.dataset.state = 'entering'

      stateTimer = setTimeout(() => {
        if (state === 'entering') {
          state = 'open'
          vistaEl.dataset.state = 'open'
        }
      }, 1100)
    }

    function exit() {
      if (state === 'closed' || state === 'exiting') return

      clearTimeout(stateTimer)
      state = 'exiting'
      pointerActive = false
      targetPX = 0
      targetPY = 0
      if (vistaEl) delete vistaEl.dataset.edge

      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

      if (reduce) {
        stopLoop()
        if (vistaEl) {
          delete vistaEl.dataset.state
          vistaEl.hidden = true
        }
        resetCameraStyles(activeCamera)
        if (activeHome) delete activeHome.dataset.mode
        state = 'closed'
        if (typeof onExit === 'function') onExit()
        return
      }

      if (vistaEl) vistaEl.dataset.state = 'exiting'

      if (activeCamera && activeCamera !== activeStage) {
        const rig = activeCamera._vistaRig || computeCameraDolly(activeStage)
        activeCamera.style.transition = 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)'
        activeCamera.style.transform = rig.restTransform
      }

      stateTimer = setTimeout(() => {
        if (state !== 'exiting') return
        stopLoop()
        if (vistaEl) {
          delete vistaEl.dataset.state
          vistaEl.hidden = true
        }
        resetCameraStyles(activeCamera)
        if (activeHome) delete activeHome.dataset.mode
        state = 'closed'
        if (typeof onExit === 'function') onExit()
      }, 660)
    }

    function isOpen() {
      return state === 'entering' || state === 'open'
    }

    window.addEventListener('resize', () => {
      if (state !== 'closed') rebuildStaticLayers()
    })

    window.addEventListener(
      'keydown',
      e => {
        if (!isOpen()) return
        if (e.ctrlKey || e.metaKey || e.altKey) return
        const reader = document.getElementById('reader')
        const drawer = document.getElementById('drawer')
        if ((reader && reader.open) || (drawer && drawer.open)) return
        if (e.key === 'Escape' || e.key === '0' || e.key === 'Backspace') {
          e.preventDefault()
          e.stopPropagation()
          exit()
        }
      },
      true
    )

    return { enter, exit, isOpen }
  }
})()
