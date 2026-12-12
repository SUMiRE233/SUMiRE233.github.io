// 3D Skylight Camera Dolly & Frontal Winter Study Window Vista.
// Artboard reference: 1586 x 992 (skylight quad: 868,229 -> 1161,263 -> 1274,448 -> 1002,413; mullion cross: 1069,329).
(function () {
  'use strict'

  const ART_W = 1586
  const ART_H = 992
  const MULLION_X = 1069
  const MULLION_Y = 329
  const FAR_PAD = 26
  const FRAME_PAD = 20

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const lerp = (a, b, t) => a + (b - a) * t

  function mixRGB(c1, c2, t) {
    const k = clamp(t, 0, 1)
    return (
      'rgb(' +
      Math.round(lerp(c1[0], c2[0], k)) + ',' +
      Math.round(lerp(c1[1], c2[1], k)) + ',' +
      Math.round(lerp(c1[2], c2[2], k)) + ')'
    )
  }

  function mixRGBA(c1, c2, t, a) {
    const k = clamp(t, 0, 1)
    return (
      'rgba(' +
      Math.round(lerp(c1[0], c2[0], k)) + ',' +
      Math.round(lerp(c1[1], c2[1], k)) + ',' +
      Math.round(lerp(c1[2], c2[2], k)) + ',' +
      clamp(a, 0, 1).toFixed(3) + ')'
    )
  }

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

  function dayFactor() {
    const now = new Date()
    const hour = now.getHours() + now.getMinutes() / 60
    return Math.max(0, Math.cos(((hour - 12) * Math.PI) / 12))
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

  function getFrameMetrics(vw, vh) {
    const shortSide = Math.min(vw, vh)
    const side = Math.round(clamp(shortSide * 0.042, 26, 54))
    const top = Math.round(clamp(shortSide * 0.038, 24, 48))
    const sill = Math.round(clamp(vh * 0.078, 46, 88))
    const mullion = Math.round(clamp(shortSide * 0.018, 14, 24))
    const innerW = vw - side * 2
    const innerH = vh - top - sill
    const splitX = Math.round(vw * 0.5)
    const splitY = Math.round( clamp(vh * 0.47, top + innerH * 0.38, top + innerH * 0.54) )
    const halfM = Math.round(mullion * 0.5)

    const panes = [
      { x: side, y: top, w: splitX - halfM - side, h: splitY - halfM - top },
      { x: splitX + (mullion - halfM), y: top, w: vw - side - (splitX + (mullion - halfM)), h: splitY - halfM - top },
      { x: side, y: splitY + (mullion - halfM), w: splitX - halfM - side, h: vh - sill - (splitY + (mullion - halfM)) },
      { x: splitX + (mullion - halfM), y: splitY + (mullion - halfM), w: vw - side - (splitX + (mullion - halfM)), h: vh - sill - (splitY + (mullion - halfM)) }
    ]

    return { vw, vh, side, top, sill, mullion, splitX, splitY, panes }
  }

  function roundedRectSubpath(path, x, y, w, h, r) {
    const cr = Math.min(r, w * 0.25, h * 0.25)
    path.moveTo(x + cr, y)
    path.lineTo(x + w - cr, y)
    path.quadraticCurveTo(x + w, y, x + w, y + cr)
    path.lineTo(x + w, y + h - cr)
    path.quadraticCurveTo(x + w, y + h, x + w - cr, y + h)
    path.lineTo(x + cr, y + h)
    path.quadraticCurveTo(x, y + h, x, y + h - cr)
    path.lineTo(x, y + cr)
    path.quadraticCurveTo(x, y, x + cr, y)
    path.closePath()
  }

  // Procedural fallback oil/gouache snow-pine & moonlit alpine landscape matching winter.png.
  function paintProceduralBackdrop(canvas, w, h, day) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(w * dpr))
    canvas.height = Math.max(1, Math.round(h * dpr))
    const c = canvas.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)

    const rand = mulberry32(20261212)

    // 1. Winter sky gradient (deep starry indigo at night -> crisp pale cerulean by day).
    const sky = c.createLinearGradient(0, 0, 0, h * 0.78)
    sky.addColorStop(0, mixRGB([7, 14, 30], [50, 84, 122], day))
    sky.addColorStop(0.36, mixRGB([14, 29, 58], [86, 125, 164], day))
    sky.addColorStop(0.72, mixRGB([27, 52, 92], [139, 175, 208], day))
    sky.addColorStop(1, mixRGB([46, 78, 122], [196, 219, 238], day))
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)

    // 2. Soft celestial moon / winter sun alpine halo.
    const moonX = w * 0.63
    const moonY = h * 0.22
    const haloR = Math.max(w, h) * 0.42
    const halo = c.createRadialGradient(moonX, moonY, 2, moonX, moonY, haloR)
    halo.addColorStop(0, mixRGBA([228, 240, 255], [255, 252, 242], day, 0.34))
    halo.addColorStop(0.18, mixRGBA([164, 200, 245], [224, 239, 255], day, 0.17))
    halo.addColorStop(0.55, mixRGBA([96, 144, 206], [182, 212, 240], day, 0.06))
    halo.addColorStop(1, 'rgba(96,144,206,0)')
    c.fillStyle = halo
    c.fillRect(0, 0, w, h)

    // Subtle crescent/full winter moon disc at night.
    if (day < 0.85) {
      const mr = clamp(Math.min(w, h) * 0.022, 12, 24)
      c.save()
      c.globalAlpha = (1 - day * 0.88) * 0.82
      const mg = c.createRadialGradient(moonX - mr * 0.2, moonY - mr * 0.2, 1, moonX, moonY, mr * 1.4)
      mg.addColorStop(0, '#ffffff')
      mg.addColorStop(0.68, '#dcebff')
      mg.addColorStop(1, 'rgba(205,228,255,0)')
      c.fillStyle = mg
      c.beginPath()
      c.arc(moonX, moonY, mr * 1.4, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }

    // 3. Starfield visible through cold night air.
    const starVis = clamp(1 - day * 0.92, 0.04, 1)
    c.save()
    for (let i = 0; i < 165; i++) {
      const sx = rand() * w
      const sy = Math.pow(rand(), 1.25) * h * 0.56
      const sr = 0.45 + Math.pow(rand(), 2.2) * 1.65
      const sa = (0.22 + rand() * 0.68) * starVis * (1 - (sy / (h * 0.62)) * 0.55)
      c.fillStyle = i % 7 === 0 ? '#ffe9c7' : '#e8f3ff'
      c.globalAlpha = Math.max(0, sa)
      c.beginPath()
      c.arc(sx, sy, sr, 0, Math.PI * 2)
      c.fill()
      if (sr > 1.55) {
        c.globalAlpha = Math.max(0, sa * 0.28)
        c.beginPath()
        c.arc(sx, sy, sr * 3.1, 0, Math.PI * 2)
        c.fill()
      }
    }
    c.restore()

    // 4. Layered snow-mantled mountain ranges with moonlit & shadowed facets.
    function drawMountainRange(baseY, amp, rough, darkCol, litCol, mistAlpha) {
      const steps = 44
      const pts = []
      const phase1 = rand() * 6.28
      const phase2 = rand() * 6.28
      for (let i = 0; i <= steps; i++) {
        const u = i / steps
        const ridge =
          Math.sin(u * 4.2 + phase1) * 0.46 +
          Math.sin(u * 9.7 + phase2) * 0.28 +
          Math.cos(u * 17.3 + phase1 * 1.7) * rough +
          (rand() - 0.5) * rough * 0.55
        pts.push([u * w, baseY - ridge * amp])
      }

      c.beginPath()
      c.moveTo(0, h)
      for (const [px, py] of pts) c.lineTo(px, py)
      c.lineTo(w, h)
      c.closePath()
      const bodyGrad = c.createLinearGradient(0, baseY - amp, 0, baseY + amp * 1.8)
      bodyGrad.addColorStop(0, darkCol)
      bodyGrad.addColorStop(1, mixRGB([13, 25, 46], [68, 98, 130], day))
      c.fillStyle = bodyGrad
      c.fill()

      // Highlight moonlit snow slopes facing upper-right moon.
      c.save()
      c.clip()
      for (let i = 0; i < steps; i++) {
        const [x0, y0] = pts[i]
        const [x1, y1] = pts[i + 1]
        if (y1 > y0 - 1) {
          c.beginPath()
          c.moveTo(x0, y0)
          c.lineTo(x1, y1)
          c.lineTo(x1 + (x1 - x0) * 0.65, y1 + amp * 1.25)
          c.lineTo(x0 - (x1 - x0) * 0.2, y0 + amp * 0.95)
          c.closePath()
          const sg = c.createLinearGradient(0, y0, 0, y0 + amp * 1.2)
          sg.addColorStop(0, litCol)
          sg.addColorStop(1, 'rgba(140,180,220,0)')
          c.fillStyle = sg
          c.fill()
        }
      }
      c.restore()

      // Atmospheric valley mist along foothills.
      if (mistAlpha > 0) {
        const mg = c.createLinearGradient(0, baseY - amp * 0.3, 0, baseY + amp * 1.35)
        mg.addColorStop(0, 'rgba(160,196,232,0)')
        mg.addColorStop(0.55, mixRGBA([82, 122, 172], [205, 226, 244], day, mistAlpha))
        mg.addColorStop(1, mixRGBA([36, 62, 100], [176, 204, 230], day, mistAlpha * 0.7))
        c.fillStyle = mg
        c.fillRect(0, baseY - amp * 0.3, w, amp * 1.7)
      }
    }

    drawMountainRange(
      h * 0.55,
      h * 0.11,
      0.16,
      mixRGB([26, 48, 82], [96, 132, 168], day),
      mixRGBA([128, 168, 214], [224, 238, 252], day, 0.42),
      0.22
    )
    drawMountainRange(
      h * 0.63,
      h * 0.105,
      0.2,
      mixRGB([19, 37, 66], [74, 108, 144], day),
      mixRGBA([156, 196, 238], [238, 247, 255], day, 0.55),
      0.26
    )

    // 5. Rolling snowfield clearing in lower third.
    const snowGround = c.createLinearGradient(0, h * 0.64, 0, h)
    snowGround.addColorStop(0, mixRGB([42, 74, 116], [148, 182, 214], day))
    snowGround.addColorStop(0.45, mixRGB([64, 102, 148], [186, 212, 236], day))
    snowGround.addColorStop(1, mixRGB([28, 49, 82], [134, 166, 198], day))
    c.beginPath()
    c.moveTo(0, h * 0.69)
    c.bezierCurveTo(w * 0.28, h * 0.64, w * 0.66, h * 0.72, w, h * 0.66)
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.closePath()
    c.fillStyle = snowGround
    c.fill()

    // Soft snowdrift ridge highlight across the clearing.
    const drift = c.createLinearGradient(0, h * 0.73, 0, h * 0.92)
    drift.addColorStop(0, mixRGBA([168, 206, 245], [242, 249, 255], day, 0.42))
    drift.addColorStop(1, 'rgba(90,132,180,0)')
    c.beginPath()
    c.moveTo(0, h * 0.79)
    c.bezierCurveTo(w * 0.34, h * 0.73, w * 0.68, h * 0.83, w, h * 0.76)
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.closePath()
    c.fillStyle = drift
    c.fill()

    // 6. Snow-laden evergreen spruces & pines (matching winter.png's skylight forest).
    function drawSnowPine(tx, baseY, treeH, treeW, detail, alpha) {
      c.save()
      c.globalAlpha = alpha

      // Trunk hint
      c.fillStyle = mixRGB([20, 15, 16], [48, 36, 30], day)
      c.fillRect(tx - treeW * 0.045, baseY - treeH * 0.16, treeW * 0.09, treeH * 0.17)

      const tiers = detail ? 8 : 5
      const foliageDark = mixRGB([10, 24, 38], [29, 56, 74], day)
      const foliageMid = mixRGB([18, 40, 62], [46, 82, 106], day)
      const snowShadow = mixRGB([96, 138, 184], [178, 206, 232], day)
      const snowCrown = mixRGB([198, 224, 248], [246, 251, 255], day)

      for (let i = tiers - 1; i >= 0; i--) {
        const u = i / tiers // 0 = crown, 1 = lowest bough
        const tierTop = baseY - treeH * (1 - u * 0.78)
        const tierH = treeH * (0.19 + u * 0.11)
        const halfW = treeW * (0.14 + Math.pow(u + 0.12, 0.92) * 0.46)
        const sway = (rand() - 0.5) * treeW * 0.03

        // Dark evergreen needles beneath
        c.beginPath()
        c.moveTo(tx + sway, tierTop)
        c.quadraticCurveTo(tx - halfW * 0.45, tierTop + tierH * 0.52, tx - halfW, tierTop + tierH * 0.92)
        c.quadraticCurveTo(tx - halfW * 0.48, tierTop + tierH * 1.06, tx, tierTop + tierH * 0.96)
        c.quadraticCurveTo(tx + halfW * 0.48, tierTop + tierH * 1.06, tx + halfW, tierTop + tierH * 0.92)
        c.quadraticCurveTo(tx + halfW * 0.45, tierTop + tierH * 0.52, tx + sway, tierTop)
        c.closePath()
        const fg = c.createLinearGradient(tx - halfW, tierTop, tx + halfW, tierTop + tierH)
        fg.addColorStop(0, foliageDark)
        fg.addColorStop(0.65, foliageMid)
        fg.addColorStop(1, foliageDark)
        c.fillStyle = fg
        c.fill()

        // Pillowy snow cushion draped across upper boughs
        if (detail || i < tiers - 1) {
          c.beginPath()
          c.moveTo(tx + sway, tierTop + 0.5)
          c.quadraticCurveTo(tx - halfW * 0.36, tierTop + tierH * 0.38, tx - halfW * 0.86, tierTop + tierH * 0.74)
          c.quadraticCurveTo(tx - halfW * 0.42, tierTop + tierH * 0.86, tx - halfW * 0.08, tierTop + tierH * 0.68)
          c.quadraticCurveTo(tx + halfW * 0.34, tierTop + tierH * 0.88, tx + halfW * 0.88, tierTop + tierH * 0.74)
          c.quadraticCurveTo(tx + halfW * 0.38, tierTop + tierH * 0.36, tx + sway, tierTop + 0.5)
          c.closePath()
          const sg = c.createLinearGradient(tx - halfW * 0.6, tierTop, tx + halfW * 0.7, tierTop + tierH * 0.85)
          sg.addColorStop(0, snowShadow)
          sg.addColorStop(0.55, snowCrown)
          sg.addColorStop(1, snowShadow)
          c.fillStyle = sg
          c.fill()
        }
      }
      c.restore()
    }

    // Distant treeline along foothill mist
    for (let i = 0; i < 26; i++) {
      const u = (i + rand() * 0.75) / 26
      const tx = u * w
      const th = h * (0.11 + rand() * 0.08)
      const tw = th * (0.46 + rand() * 0.14)
      const by = h * (0.68 + Math.sin(u * 5.2) * 0.025 + rand() * 0.02)
      drawSnowPine(tx, by, th, tw, false, 0.68)
    }

    // Frozen mist ribbon between distant & foreground spruces
    const forestMist = c.createLinearGradient(0, h * 0.62, 0, h * 0.84)
    forestMist.addColorStop(0, 'rgba(130,174,220,0)')
    forestMist.addColorStop(0.5, mixRGBA([78, 120, 172], [202, 224, 244], day, 0.24))
    forestMist.addColorStop(1, 'rgba(78,120,172,0)')
    c.fillStyle = forestMist
    c.fillRect(0, h * 0.62, w, h * 0.24)

    // Hero foreground snow-laden spruces framing left, center-left, and right panes (just like winter.png!)
    const heroTrees = [
      [0.06, 0.91, 0.54],
      [0.14, 0.88, 0.43],
      [0.23, 0.84, 0.31],
      [0.33, 0.82, 0.24],
      [0.44, 0.83, 0.21],
      [0.57, 0.82, 0.22],
      [0.68, 0.85, 0.29],
      [0.77, 0.88, 0.38],
      [0.86, 0.91, 0.48],
      [0.95, 0.93, 0.56]
    ]
    for (const [ux, uy, uh] of heroTrees) {
      const th = h * (uh + (rand() - 0.5) * 0.03)
      const tw = th * (0.52 + rand() * 0.08)
      drawSnowPine(w * ux + (rand() - 0.5) * w * 0.02, h * uy, th, tw, true, 0.96)
    }

    // Subtle warm golden attic window light spill onto nearest snow just outside the sill.
    const sillSpill = c.createRadialGradient(w * 0.42, h * 0.98, 10, w * 0.46, h * 0.96, Math.max(w, h) * 0.44)
    sillSpill.addColorStop(0, 'rgba(255, 190, 108, 0.13)')
    sillSpill.addColorStop(0.5, 'rgba(255, 176, 88, 0.045)')
    sillSpill.addColorStop(1, 'rgba(255, 176, 88, 0)')
    c.fillStyle = sillSpill
    c.fillRect(0, h * 0.55, w, h * 0.45)
  }

  // Cached ice frost / dendritic fern-rime crystals & exterior sill snow cushions on the 4 panes.
  function paintFrostLayer(canvas, metrics, pad) {
    const { vw, vh, panes } = metrics
    const fw = vw + pad * 2
    const fh = vh + pad * 2
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(fw * dpr))
    canvas.height = Math.max(1, Math.round(fh * dpr))
    const c = canvas.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, fw, fh)

    const rand = mulberry32(991827)

    function drawFernBranch(x, y, angle, len, depth, alpha) {
      if (depth <= 0 || len < 2.2) return
      const ex = x + Math.cos(angle) * len
      const ey = y + Math.sin(angle) * len
      c.strokeStyle = 'rgba(232, 245, 255,' + alpha.toFixed(3) + ')'
      c.lineWidth = Math.max(0.45, depth * 0.36)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(ex, ey)
      c.stroke()

      const subCount = depth >= 3 ? 3 : 2
      for (let i = 1; i <= subCount; i++) {
        const t = i / (subCount + 0.4)
        const bx = lerp(x, ex, t)
        const by = lerp(y, ey, t)
        const subLen = len * (0.46 - t * 0.14) * (0.85 + rand() * 0.3)
        // 60-degree hexagonal ice crystal branching
        drawFernBranch(bx, by, angle + 0.92 + (rand() - 0.5) * 0.16, subLen, depth - 1, alpha * 0.76)
        drawFernBranch(bx, by, angle - 0.92 + (rand() - 0.5) * 0.16, subLen, depth - 1, alpha * 0.76)
      }
      drawFernBranch(ex, ey, angle + (rand() - 0.5) * 0.2, len * 0.58, depth - 1, alpha * 0.82)
    }

    c.lineCap = 'round'

    panes.forEach((p, idx) => {
      const px = p.x + pad
      const py = p.y + pad
      const pw = p.w
      const ph = p.h
      if (pw <= 10 || ph <= 10) return

      c.save()
      const clipPath = new Path2D()
      roundedRectSubpath(clipPath, px, py, pw, ph, 3)
      c.clip(clipPath)

      // Cold misty condensation rim inside each pane edge
      const corners = [
        [px, py, 0.22, 1.35, idx === 0],
        [px + pw, py, 1.8, 2.92, idx === 1],
        [px, py + ph, -1.35, -0.22, idx === 2],
        [px + pw, py + ph, -2.92, -1.8, idx === 3]
      ]

      const baseReach = Math.min(pw, ph)
      for (const [cx, cy, a0, a1, isOuterCorner] of corners) {
        const reach = baseReach * (isOuterCorner ? 0.34 : 0.21)
        const bloom = c.createRadialGradient(cx, cy, 1, cx, cy, reach)
        bloom.addColorStop(0, isOuterCorner ? 'rgba(218, 238, 255, 0.26)' : 'rgba(214, 235, 255, 0.15)')
        bloom.addColorStop(0.5, 'rgba(200, 228, 255, 0.065)')
        bloom.addColorStop(1, 'rgba(200, 228, 255, 0)')
        c.fillStyle = bloom
        c.fillRect(cx - reach, cy - reach, reach * 2, reach * 2)

        // Feathery ice needles radiating inward from the glazing corner
        const fronds = isOuterCorner ? 6 : 4
        for (let f = 0; f < fronds; f++) {
          const u = (f + 0.25 + rand() * 0.5) / fronds
          const ang = lerp(a0, a1, u)
          const len = reach * (0.28 + rand() * 0.24) * (1 - Math.abs(u - 0.5) * 0.35)
          drawFernBranch(cx, cy, ang, len, isOuterCorner ? 3 : 2, isOuterCorner ? 0.32 : 0.21)
        }

        // Tiny crystalline ice stipples near corner putty
        const dots = isOuterCorner ? 34 : 18
        for (let d = 0; d < dots; d++) {
          const r = Math.pow(rand(), 1.6) * reach * 0.68
          const ang = lerp(a0 - 0.12, a1 + 0.12, rand())
          c.fillStyle = 'rgba(238, 248, 255,' + (0.07 + rand() * 0.2).toFixed(3) + ')'
          c.beginPath()
          c.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 0.45 + rand() * 1.1, 0, Math.PI * 2)
          c.fill()
        }
      }

      // Soft exterior snow cushion resting outside the bottom edge of each glass pane
      const snowH = clamp(ph * (idx >= 2 ? 0.055 : 0.036), 7, 22)
      const by = py + ph
      c.beginPath()
      c.moveTo(px - 2, by + 2)
      c.lineTo(px - 2, by - snowH * 0.85)
      c.bezierCurveTo(
        px + pw * 0.25, by - snowH * (1.15 + (idx % 2) * 0.18),
        px + pw * 0.72, by - snowH * (0.68 + ((idx + 1) % 2) * 0.35),
        px + pw + 2, by - snowH * 0.92
      )
      c.lineTo(px + pw + 2, by + 2)
      c.closePath()
      const cushion = c.createLinearGradient(0, by - snowH * 1.25, 0, by + 2)
      cushion.addColorStop(0, 'rgba(238, 248, 255, 0.74)')
      cushion.addColorStop(0.55, 'rgba(176, 208, 240, 0.62)')
      cushion.addColorStop(1, 'rgba(110, 148, 192, 0.55)')
      c.fillStyle = cushion
      c.fill()

      c.restore()
    })
  }

  // Architectural 4-pane roasted cedar / aged pine casement frame & deep angled wooden sill.
  function paintWoodenFrame(canvas, metrics, pad) {
    const { vw, vh, side, top, sill, mullion, splitX, splitY, panes } = metrics
    const fw = vw + pad * 2
    const fh = vh + pad * 2
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(fw * dpr))
    canvas.height = Math.max(1, Math.round(fh * dpr))
    const c = canvas.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, fw, fh)

    const rand = mulberry32(48271)

    // Build even-odd mask: full canvas minus the 4 glass pane openings.
    const woodMask = new Path2D()
    woodMask.rect(0, 0, fw, fh)
    for (const p of panes) {
      if (p.w > 4 && p.h > 4) {
        roundedRectSubpath(woodMask, p.x + pad, p.y + pad, p.w, p.h, 3)
      }
    }

    c.save()
    c.clip(woodMask, 'evenodd')

    // Base roasted cedar fill
    c.fillStyle = '#24120a'
    c.fillRect(0, 0, fw, fh)

    function paintTimberRegion(x, y, w, h, horizontal, lightBias) {
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()

      const g = horizontal
        ? c.createLinearGradient(0, y, 0, y + h)
        : c.createLinearGradient(x, 0, x + w, 0)

      if (lightBias === 'sill') {
        // Deep angled wooden window ledge catching cool snow-blue at glass rabbet & warm desk lamp inside
        g.addColorStop(0, '#3a2318')
        g.addColorStop(0.11, '#633920')
        g.addColorStop(0.46, '#7a4525')
        g.addColorStop(0.76, '#582f18')
        g.addColorStop(0.86, '#8c512b')
        g.addColorStop(1, '#1b0d07')
      } else {
        g.addColorStop(0, '#1c0e07')
        g.addColorStop(0.22, '#432313')
        g.addColorStop(0.52, '#5c321c')
        g.addColorStop(0.8, '#3d1f11')
        g.addColorStop(1, '#1a0c06')
      }
      c.fillStyle = g
      c.fillRect(x, y, w, h)

      // Fine organic wood-grain fibers matching winter.png's hand-painted cedar planks
      const lines = Math.max(12, Math.round((horizontal ? h : w) * 0.55))
      for (let i = 0; i < lines; i++) {
        const pos = rand()
        const dark = i % 3 !== 0
        c.strokeStyle = dark
          ? 'rgba(16, 7, 3,' + (0.1 + rand() * 0.18).toFixed(3) + ')'
          : 'rgba(196, 124, 68,' + (0.05 + rand() * 0.1).toFixed(3) + ')'
        c.lineWidth = 0.6 + rand() * 1.35
        c.beginPath()
        if (horizontal) {
          const ly = y + pos * h
          const wave = (rand() - 0.5) * 3.5
          c.moveTo(x, ly)
          c.bezierCurveTo(x + w * 0.33, ly + wave, x + w * 0.67, ly - wave, x + w, ly + (rand() - 0.5) * 2)
        } else {
          const lx = x + pos * w
          const wave = (rand() - 0.5) * 3.5
          c.moveTo(lx, y)
          c.bezierCurveTo(lx + wave, y + h * 0.33, lx - wave, y + h * 0.67, lx + (rand() - 0.5) * 2, y + h)
        }
        c.stroke()
      }
      c.restore()
    }

    const ox = pad
    const oy = pad
    const halfM = Math.round(mullion * 0.5)

    // Outer jambs (vertical timber)
    paintTimberRegion(0, 0, ox + side, fh, false, 'jamb')
    paintTimberRegion(ox + vw - side, 0, side + pad, fh, false, 'jamb')

    // Top header (horizontal timber)
    paintTimberRegion(ox + side * 0.5, 0, vw - side, oy + top, true, 'header')

    // Vertical central mullion
    paintTimberRegion(ox + splitX - halfM, oy + top, mullion, vh - top - sill, false, 'mullion')

    // Horizontal central mullion (mortised cleanly across intersection)
    paintTimberRegion(ox + side, oy + splitY - halfM, vw - side * 2, mullion, true, 'mullion')

    // Deep angled bottom wooden window sill / ledge
    const sillY = oy + vh - sill
    paintTimberRegion(0, sillY, fw, sill + pad, true, 'sill')

    // Cool exterior snow-sky bounce light kissing the back rabbet of the wooden sill
    const coolBounce = c.createLinearGradient(0, sillY, 0, sillY + sill * 0.34)
    coolBounce.addColorStop(0, 'rgba(176, 214, 255, 0.22)')
    coolBounce.addColorStop(1, 'rgba(176, 214, 255, 0)')
    c.fillStyle = coolBounce
    c.fillRect(ox + side * 0.6, sillY, vw - side * 1.2, sill * 0.34)

    // Warm desk-lamp & moon-globe interior glow across the wooden sill & lower-left jamb
    const lampWarmth = c.createRadialGradient(
      ox + vw * 0.16, sillY + sill * 0.65, 10,
      ox + vw * 0.24, sillY + sill * 0.5, Math.max(vw, vh) * 0.62
    )
    lampWarmth.addColorStop(0, 'rgba(255, 184, 96, 0.26)')
    lampWarmth.addColorStop(0.55, 'rgba(240, 152, 68, 0.09)')
    lampWarmth.addColorStop(1, 'rgba(240, 152, 68, 0)')
    c.fillStyle = lampWarmth
    c.fillRect(0, 0, fw, fh)

    // Sill bullnose lip highlight & under-lip shadow
    const lipY = sillY + sill * 0.78
    c.strokeStyle = 'rgba(255, 202, 134, 0.28)'
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(0, lipY)
    c.lineTo(fw, lipY)
    c.stroke()

    c.strokeStyle = 'rgba(12, 5, 2, 0.62)'
    c.lineWidth = 2.4
    c.beginPath()
    c.moveTo(0, lipY + 2.5)
    c.lineTo(fw, lipY + 2.5)
    c.stroke()

    // Miter joint lines at outer casement corners
    c.strokeStyle = 'rgba(14, 6, 3, 0.55)'
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(ox + side, oy + top)
    c.moveTo(fw, 0)
    c.lineTo(ox + vw - side, oy + top)
    c.moveTo(0, sillY + sill * 0.5)
    c.lineTo(ox + side, sillY)
    c.moveTo(fw, sillY + sill * 0.5)
    c.lineTo(ox + vw - side, sillY)
    c.stroke()

    // Cozy dark attic eave vignette around extreme outer perimeter
    const eave = c.createRadialGradient(fw * 0.5, fh * 0.48, Math.min(vw, vh) * 0.42, fw * 0.5, fh * 0.5, Math.hypot(fw, fh) * 0.54)
    eave.addColorStop(0, 'rgba(10, 5, 3, 0)')
    eave.addColorStop(0.78, 'rgba(10, 5, 3, 0.16)')
    eave.addColorStop(1, 'rgba(8, 4, 2, 0.52)')
    c.fillStyle = eave
    c.fillRect(0, 0, fw, fh)

    c.restore()

    // 3D chamfered glazing moldings around each of the 4 panes
    for (const p of panes) {
      if (p.w <= 4 || p.h <= 4) continue
      const px = p.x + pad
      const py = p.y + pad
      const pw = p.w
      const ph = p.h

      // Deep putty groove right against glass
      const groove = new Path2D()
      roundedRectSubpath(groove, px - 0.5, py - 0.5, pw + 1, ph + 1, 3.5)
      c.strokeStyle = 'rgba(11, 5, 3, 0.85)'
      c.lineWidth = 2.4
      c.stroke(groove)

      // Cool blue sky rim-light on bottom & right glazing bevel
      c.save()
      c.strokeStyle = 'rgba(172, 214, 255, 0.24)'
      c.lineWidth = 1.15
      c.beginPath()
      c.moveTo(px + 3, py + ph + 1.2)
      c.lineTo(px + pw - 3, py + ph + 1.2)
      c.moveTo(px + pw + 1.2, py + 3)
      c.lineTo(px + pw + 1.2, py + ph - 3)
      c.stroke()

      // Warm golden attic lamp highlight on inner chamfer bevel
      c.strokeStyle = 'rgba(255, 196, 120, 0.30)'
      c.lineWidth = 1.35
      c.beginPath()
      c.moveTo(px - 3.2, py + ph - 2)
      c.lineTo(px - 3.2, py + 2)
      c.lineTo(px + pw - 2, py - 3.2)
      c.stroke()
      c.restore()
    }
  }

  window.createWindowVista = function ({ onExit } = {}) {
    let state = 'closed' // 'closed' | 'entering' | 'open' | 'exiting'
    let activeHome = null
    let activeCamera = null
    let activeStage = null

    let vistaEl = null
    let farEl = null
    let bgCanvas = null
    let photoEl = null
    let daylightEl = null
    let weatherCanvas = null
    let weatherCtx = null
    let frameWrapEl = null
    let frostCanvas = null
    let frameCanvas = null

    let rafId = 0
    let stateTimer = 0
    let lastTime = 0
    let lastDayCheck = 0
    let lastDayBucket = -1
    let vw = 0
    let vh = 0
    let dpr = 1
    let metrics = null
    let photoLoaded = false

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

    function updateDayTint(day) {
      if (!daylightEl || !photoEl) return
      daylightEl.style.background =
        'linear-gradient(180deg, rgba(166,208,255,' + (day * 0.22).toFixed(3) + ') 0%, ' +
        'rgba(205,230,255,' + (day * 0.14).toFixed(3) + ') 62%, ' +
        'rgba(255,204,142,' + (0.025 + (1 - day) * 0.03).toFixed(3) + ') 100%)'
      if (photoLoaded) {
        photoEl.style.filter =
          'brightness(' + (0.94 + day * 0.22).toFixed(3) + ') ' +
          'saturate(' + (1.02 - day * 0.04).toFixed(3) + ')'
      }
    }

    function rebuildStaticLayers(forceBackdrop) {
      if (!vistaEl) return
      const nw = window.innerWidth
      const nh = window.innerHeight
      const ndpr = Math.min(2, window.devicePixelRatio || 1)
      const prevW = vw
      const prevH = vh
      const sizeChanged = nw !== vw || nh !== vh || ndpr !== dpr
      vw = nw
      vh = nh
      dpr = ndpr

      const day = dayFactor()
      const dayBucket = Math.round(day * 24)

      if (sizeChanged) {
        weatherCanvas.width = Math.max(1, Math.round(vw * dpr))
        weatherCanvas.height = Math.max(1, Math.round(vh * dpr))
        metrics = getFrameMetrics(vw, vh)
        paintFrostLayer(frostCanvas, metrics, FRAME_PAD)
        paintWoodenFrame(frameCanvas, metrics, FRAME_PAD)
        if (!farFlakes.length) {
          initParticles(vw, vh)
        } else if (prevW > 0 && prevH > 0) {
          const sx = vw / prevW
          const sy = vh / prevH
          for (const f of farFlakes) { f.x *= sx; f.y *= sy }
          for (const f of midFlakes) { f.x *= sx; f.y *= sy }
          for (const f of bokehFlakes) { f.x *= sx; f.y *= sy }
        }
      }

      if (sizeChanged || forceBackdrop || dayBucket !== lastDayBucket) {
        lastDayBucket = dayBucket
        paintProceduralBackdrop(bgCanvas, vw + FAR_PAD * 2, vh + FAR_PAD * 2, day)
        updateDayTint(day)
      }
    }

    function isOuterWoodHit(clientX, clientY) {
      if (!metrics) return false
      const fx = clientX + curPX * 10
      const fy = clientY + curPY * 7
      const pad = 6
      return (
        fx <= metrics.side + pad ||
        fx >= vw - metrics.side - pad ||
        fy <= metrics.top + pad ||
        fy >= vh - metrics.sill - pad
      )
    }

    function ensureDOM(homeEl) {
      if (vistaEl) {
        if (vistaEl.parentElement !== homeEl) homeEl.appendChild(vistaEl)
        return
      }

      vistaEl = document.createElement('div')
      vistaEl.id = 'vista'
      vistaEl.setAttribute('role', 'region')
      vistaEl.setAttribute('aria-label', '窗外雪景')
      vistaEl.hidden = true

      farEl = document.createElement('div')
      farEl.className = 'vista-far'

      bgCanvas = document.createElement('canvas')
      bgCanvas.className = 'vista-bg'

      photoEl = document.createElement('img')
      photoEl.className = 'vista-photo'
      photoEl.alt = ''
      photoEl.draggable = false
      photoEl.decoding = 'async'
      photoEl.onload = () => {
        if (photoEl.naturalWidth > 0) {
          photoLoaded = true
          photoEl.classList.add('is-loaded')
          updateDayTint(dayFactor())
        }
      }
      photoEl.onerror = () => {
        photoLoaded = false
        photoEl.classList.remove('is-loaded')
      }
      photoEl.src = 'attic/vista.jpg'
      if (photoEl.complete && photoEl.naturalWidth > 0) {
        photoLoaded = true
        photoEl.classList.add('is-loaded')
      }

      daylightEl = document.createElement('div')
      daylightEl.className = 'vista-daylight'

      farEl.append(bgCanvas, photoEl, daylightEl)

      weatherCanvas = document.createElement('canvas')
      weatherCanvas.className = 'vista-weather'
      weatherCtx = weatherCanvas.getContext('2d')

      frameWrapEl = document.createElement('div')
      frameWrapEl.className = 'vista-frame-wrap'

      frostCanvas = document.createElement('canvas')
      frostCanvas.className = 'vista-frost'

      frameCanvas = document.createElement('canvas')
      frameCanvas.className = 'vista-frame'

      frameWrapEl.append(frostCanvas, frameCanvas)
      vistaEl.append(farEl, weatherCanvas, frameWrapEl)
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
        'translate3d(' + (curPX * 14).toFixed(2) + 'px,' + (curPY * 10).toFixed(2) + 'px,0) scale(1.06)'
      frameWrapEl.style.transform =
        'translate3d(' + (-curPX * 10).toFixed(2) + 'px,' + (-curPY * 7).toFixed(2) + 'px,0) scale(1.028)'

      // Periodic check for local-time daylight drift
      if (now - lastDayCheck > 30000) {
        lastDayCheck = now
        const db = Math.round(dayFactor() * 24)
        if (db !== lastDayBucket) rebuildStaticLayers(true)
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
      rebuildStaticLayers(false)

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
      if (state !== 'closed') rebuildStaticLayers(false)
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
