'use strict'

;(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory()
  } else {
    root.BotanicaScenes = factory()
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // Deterministic PRNG for procedural foliage/textures so Left & Right match 100%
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

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function drawLeaf(ctx, x, y, len, wid, angle, color, veinColor) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(len * 0.45, -wid, len, 0)
    ctx.quadraticCurveTo(len * 0.45, wid, 0, 0)
    ctx.fill()
    if (veinColor) {
      ctx.strokeStyle = veinColor
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(3, 0)
      ctx.lineTo(len * 0.85, 0)
      ctx.stroke()
    }
    ctx.restore()
  }

  function drawFlower(ctx, x, y, r, petals, petalColor, centerColor, rot = 0) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    for (let i = 0; i < petals; i++) {
      ctx.save()
      ctx.rotate((i * Math.PI * 2) / petals)
      ctx.fillStyle = petalColor
      ctx.beginPath()
      ctx.ellipse(r * 0.65, 0, r * 0.55, r * 0.34, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = centerColor
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawButterfly(ctx, x, y, scale, wingColor, accent, angle = -0.25) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    ctx.fillStyle = wingColor
    ctx.beginPath()
    ctx.ellipse(-11, -7, 13, 9, -0.4, 0, Math.PI * 2)
    ctx.ellipse(11, -7, 13, 9, 0.4, 0, Math.PI * 2)
    ctx.ellipse(-8, 7, 9, 7, 0.3, 0, Math.PI * 2)
    ctx.ellipse(8, 7, 9, 7, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(-13, -7, 3.6, 0, Math.PI * 2)
    ctx.arc(13, -7, 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1b1612'
    ctx.beginPath()
    ctx.ellipse(0, 0, 2.3, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawPot(ctx, x, y, w, h, color, rimColor) {
    ctx.save()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x - w * 0.44, y)
    ctx.lineTo(x + w * 0.44, y)
    ctx.lineTo(x + w * 0.34, y + h)
    ctx.lineTo(x - w * 0.34, y + h)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = rimColor
    roundRect(ctx, x - w * 0.5, y - 12, w, 15, 5)
    ctx.fill()
    ctx.restore()
  }

  function drawSunbeams(ctx, x0, y0, count, spread, color) {
    ctx.save()
    for (let i = 0; i < count; i++) {
      const grad = ctx.createLinearGradient(x0, y0, x0 + i * spread, 768)
      grad.addColorStop(0, color)
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(x0 + i * 70, y0)
      ctx.lineTo(x0 + i * 70 + 48, y0)
      ctx.lineTo(x0 + i * spread + 220, 768)
      ctx.lineTo(x0 + i * spread + 60, 768)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Scene 1: Glass Conservatory Morning
  function renderConservatory(ctx, has) {
    // Sky & Glass dome background
    const sky = ctx.createLinearGradient(0, 0, 0, 768)
    sky.addColorStop(0, '#123e36')
    sky.addColorStop(0.45, '#1e5b4c')
    sky.addColorStop(1, '#0e2820')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1024, 768)

    // Sunburst outside glass
    const sunGrad = ctx.createRadialGradient(240, 140, 10, 240, 140, 320)
    sunGrad.addColorStop(0, 'rgba(255, 243, 196, 0.72)')
    sunGrad.addColorStop(0.5, 'rgba(240, 214, 138, 0.22)')
    sunGrad.addColorStop(1, 'rgba(240, 214, 138, 0)')
    ctx.fillStyle = sunGrad
    ctx.fillRect(0, 0, 1024, 520)

    // Arched Victorian iron mullions
    ctx.strokeStyle = '#2d4a41'
    ctx.lineWidth = 8
    for (let i = 0; i < 4; i++) {
      const cx = 140 + i * 248
      ctx.beginPath()
      ctx.arc(cx, 250, 118, Math.PI, 0)
      ctx.lineTo(cx + 118, 560)
      ctx.moveTo(cx - 118, 250)
      ctx.lineTo(cx - 118, 560)
      ctx.stroke()
    }
    // Diff 0: Stained glass rosette center color
    ctx.save()
    ctx.beginPath()
    ctx.arc(512, 118, 46, 0, Math.PI * 2)
    ctx.fillStyle = has(0) ? '#e87a90' : '#f2c86b'
    ctx.fill()
    ctx.strokeStyle = '#18332b'
    ctx.lineWidth = 5
    ctx.stroke()
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4
      ctx.beginPath()
      ctx.moveTo(512, 118)
      ctx.lineTo(512 + Math.cos(ang) * 44, 118 + Math.sin(ang) * 44)
      ctx.stroke()
    }
    ctx.restore()

    drawSunbeams(ctx, 130, 0, 3, 110, 'rgba(255, 244, 198, 0.13)')

    // Stone greenhouse floor
    const floor = ctx.createLinearGradient(0, 540, 0, 768)
    floor.addColorStop(0, '#273832')
    floor.addColorStop(1, '#121d19')
    ctx.fillStyle = floor
    ctx.fillRect(0, 540, 1024, 228)
    // Tile lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 2
    for (let y = 570; y < 768; y += 44) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(1024, y)
      ctx.stroke()
    }

    // Wooden potting bench
    ctx.fillStyle = '#5c3c28'
    roundRect(ctx, 88, 480, 848, 34, 8)
    ctx.fill()
    ctx.fillStyle = '#442b1c'
    ctx.fillRect(130, 514, 24, 180)
    ctx.fillRect(870, 514, 24, 180)
    ctx.fillRect(130, 610, 764, 16)

    // Hanging basket left (Diff 1: missing extra hanging vine)
    ctx.strokeStyle = '#9e8458'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(210, 0)
    ctx.lineTo(210, 185)
    ctx.stroke()
    drawPot(ctx, 210, 192, 92, 42, '#b96944', '#d4825c')
    for (let i = -3; i <= 3; i++) {
      drawLeaf(ctx, 210 + i * 10, 186, 62, 18, -1.6 + i * 0.32, '#35a66f', '#82e8b4')
    }
    if (!has(1)) {
      drawLeaf(ctx, 195, 232, 68, 16, 1.8, '#2b8a5b', '#73d9a5')
      drawLeaf(ctx, 224, 232, 66, 16, 1.3, '#38b276', '#8ef0be')
    }

    // Hanging brass lantern right (Diff 2: lit glow vs unlit)
    ctx.strokeStyle = '#b4924c'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(830, 0)
    ctx.lineTo(830, 170)
    ctx.stroke()
    ctx.fillStyle = has(2) ? '#3c574d' : '#ffdf78'
    roundRect(ctx, 804, 170, 52, 74, 14)
    ctx.fill()
    ctx.strokeStyle = '#c89e4b'
    ctx.lineWidth = 4
    ctx.stroke()
    if (!has(2)) {
      const lg = ctx.createRadialGradient(830, 207, 8, 830, 207, 90)
      lg.addColorStop(0, 'rgba(255, 232, 130, 0.45)')
      lg.addColorStop(1, 'rgba(255, 232, 130, 0)')
      ctx.fillStyle = lg
      ctx.beginPath()
      ctx.arc(830, 207, 90, 0, Math.PI * 2)
      ctx.fill()
    }

    // Monstera plant on left bench (Diff 3: pot color terracotta vs cobalt)
    const leftPotCol = has(3) ? '#2f6f99' : '#c7663e'
    const leftRimCol = has(3) ? '#4b92bd' : '#e08057'
    for (let i = 0; i < 6; i++) {
      const ang = -2.4 + i * 0.36
      drawLeaf(ctx, 210, 395, 120, 38, ang, i % 2 ? '#238257' : '#32a36e', '#8ce8ba')
    }
    drawPot(ctx, 210, 405, 118, 76, leftPotCol, leftRimCol)

    // Brass watering can center-left (Diff 4: spout direction flipped)
    ctx.save()
    ctx.translate(425, 438)
    if (has(4)) ctx.scale(-1, 1)
    ctx.fillStyle = '#d4a64a'
    roundRect(ctx, -38, -32, 76, 74, 10)
    ctx.fill()
    ctx.strokeStyle = '#b4832c'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(-36, 4, 24, Math.PI * 0.5, Math.PI * 1.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(36, 12)
    ctx.lineTo(78, -28)
    ctx.stroke()
    ctx.fillStyle = '#f0ca72'
    ctx.beginPath()
    ctx.ellipse(82, -32, 10, 15, 0.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Blooming Orchid center-right (Diff 5: 3 blossoms vs 2 blossoms)
    ctx.strokeStyle = '#3b8c57'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(645, 412)
    ctx.quadraticCurveTo(635, 320, 675, 255)
    ctx.stroke()
    drawFlower(ctx, 668, 265, 26, 5, '#f6a5c0', '#ffe07d')
    drawFlower(ctx, 646, 315, 24, 5, '#f48fb1', '#ffe07d')
    if (!has(5)) {
      drawFlower(ctx, 682, 336, 22, 5, '#f8bbd0', '#ffe07d')
    }
    drawPot(ctx, 645, 412, 96, 68, '#d9cfc1', '#efe7da')

    // Tall Fern on right (Diff 6: golden butterfly resting on fern)
    for (let i = 0; i < 7; i++) {
      drawLeaf(ctx, 835, 405, 130, 26, -2.5 + i * 0.33, '#2d9460', '#7ee3ae')
    }
    drawPot(ctx, 835, 408, 108, 72, '#b55e3c', '#cf7754')
    if (!has(6)) {
      drawButterfly(ctx, 892, 316, 1.15, '#f7c948', '#fff5cc', -0.3)
    }

    // Blue butterfly floating top-left (Diff 7: color blue vs coral)
    drawButterfly(ctx, 355, 215, 1.25, has(7) ? '#ff7f6e' : '#66c7ff', '#ffffff', 0.25)

    // Stack of gardening books under bench (Diff 8: red book missing on top)
    ctx.fillStyle = '#2d5c4e'
    roundRect(ctx, 270, 578, 130, 32, 4)
    ctx.fill()
    ctx.fillStyle = '#8b6a3e'
    roundRect(ctx, 282, 550, 114, 28, 4)
    ctx.fill()
    if (!has(8)) {
      ctx.fillStyle = '#a83e4a'
      roundRect(ctx, 294, 526, 94, 24, 4)
      ctx.fill()
    }

    // Sleeping ginger cat on floor bottom-right (Diff 9: cat collar / bell present vs missing)
    ctx.save()
    ctx.translate(680, 678)
    ctx.fillStyle = '#d98a45'
    ctx.beginPath()
    ctx.ellipse(0, 0, 56, 32, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-40, -14, 24, 0, Math.PI * 2)
    ctx.fill()
    // ears
    ctx.beginPath()
    ctx.moveTo(-56, -28)
    ctx.lineTo(-48, -48)
    ctx.lineTo(-36, -34)
    ctx.moveTo(-36, -34)
    ctx.lineTo(-26, -48)
    ctx.lineTo(-20, -26)
    ctx.fill()
    // tail
    ctx.strokeStyle = '#c47533'
    ctx.lineWidth = 12
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(48, 8)
    ctx.quadraticCurveTo(85, 22, 76, -8)
    ctx.stroke()
    // sleeping eyes
    ctx.strokeStyle = '#3a2210'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(-48, -12, 5, 0.1, Math.PI - 0.1)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(-33, -12, 5, 0.1, Math.PI - 0.1)
    ctx.stroke()
    if (!has(9)) {
      ctx.fillStyle = '#ffdf70'
      ctx.beginPath()
      ctx.arc(-28, 6, 8, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // Scene 2: Lotus Pond Garden
  function renderLotusPond(ctx, has) {
    const water = ctx.createLinearGradient(0, 0, 0, 768)
    water.addColorStop(0, '#0d3638')
    water.addColorStop(0.5, '#134d4f')
    water.addColorStop(1, '#092629')
    ctx.fillStyle = water
    ctx.fillRect(0, 0, 1024, 768)

    // Ripples
    ctx.strokeStyle = 'rgba(162, 242, 232, 0.12)'
    ctx.lineWidth = 2
    for (const [rx, ry, rr] of [[240, 290, 95], [680, 480, 120], [450, 620, 85]]) {
      ctx.beginPath()
      ctx.ellipse(rx, ry, rr, rr * 0.45, 0, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Wooden dock top-left (Diff 0: extra plank nail/lantern on dock)
    ctx.fillStyle = '#5a3d2b'
    ctx.fillRect(0, 0, 320, 120)
    ctx.strokeStyle = '#3a2417'
    ctx.lineWidth = 3
    for (let x = 40; x < 320; x += 48) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 120)
      ctx.stroke()
    }
    if (!has(0)) {
      ctx.fillStyle = '#f6d475'
      roundRect(ctx, 236, 36, 46, 56, 10)
      ctx.fill()
      ctx.strokeStyle = '#3a2417'
      ctx.lineWidth = 4
      ctx.stroke()
    }

    // Stone lantern top-right (Diff 1: flame inside stone lantern)
    ctx.fillStyle = '#6c7a78'
    roundRect(ctx, 840, 105, 86, 110, 10)
    ctx.fill()
    ctx.fillStyle = '#52605e'
    ctx.beginPath()
    ctx.moveTo(815, 115)
    ctx.lineTo(883, 62)
    ctx.lineTo(951, 115)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = has(1) ? '#263332' : '#ffcf66'
    roundRect(ctx, 863, 134, 40, 44, 6)
    ctx.fill()

    // Lily pads
    function lilyPad(x, y, r, notchAng, col = '#2a8559') {
      ctx.save()
      ctx.translate(x, y)
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, r, notchAng + 0.25, notchAng + Math.PI * 2 - 0.25)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(155, 240, 195, 0.25)'
      ctx.lineWidth = 2
      for (let i = 0; i < 6; i++) {
        const a = notchAng + 0.6 + i * 0.9
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85)
        ctx.stroke()
      }
      ctx.restore()
    }

    lilyPad(205, 310, 82, 0.4)
    lilyPad(365, 225, 64, 2.1, '#23754d')
    lilyPad(610, 260, 88, 4.2)
    lilyPad(795, 395, 78, 1.3, '#2f9462')
    lilyPad(260, 585, 92, 5.1)
    lilyPad(565, 595, 84, 3.0, '#24784f')
    // Diff 2: small extra lily pad center
    if (!has(2)) {
      lilyPad(465, 395, 48, 0.9, '#39a870')
    }

    // Lotus blossoms
    // Diff 3: left lotus pink vs white
    drawFlower(ctx, 205, 305, 40, 8, has(3) ? '#f7f9fb' : '#ff99bd', '#ffd966')
    drawFlower(ctx, 615, 255, 44, 8, '#ffb3cf', '#ffd966', 0.3)
    // Diff 4: bottom-left lotus missing
    if (!has(4)) {
      drawFlower(ctx, 265, 580, 38, 8, '#ff8cb4', '#ffe17d', 0.2)
    }
    // Diff 5: bottom-right lotus color peach vs lavender
    drawFlower(ctx, 565, 590, 36, 8, has(5) ? '#b89cff' : '#ffb88c', '#ffe17d')

    // Koi fish
    function drawKoi(x, y, scale, angle, bodyCol, spotCol) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.scale(scale, scale)
      ctx.fillStyle = bodyCol
      ctx.beginPath()
      ctx.ellipse(0, 0, 48, 17, 0, 0, Math.PI * 2)
      ctx.fill()
      // tail
      ctx.beginPath()
      ctx.moveTo(-42, 0)
      ctx.lineTo(-68, -18)
      ctx.lineTo(-60, 0)
      ctx.lineTo(-68, 18)
      ctx.closePath()
      ctx.fill()
      // spots
      ctx.fillStyle = spotCol
      ctx.beginPath()
      ctx.ellipse(8, -4, 14, 9, 0.2, 0, Math.PI * 2)
      ctx.ellipse(-16, 4, 10, 6, -0.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#111'
      ctx.beginPath()
      ctx.arc(34, -6, 2.8, 0, Math.PI * 2)
      ctx.arc(34, 6, 2.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Diff 6: Koi #1 facing direction flipped
    drawKoi(435, 495, 1.15, has(6) ? 2.7 : -0.45, '#ff7340', '#fff7e8')
    // Diff 7: Koi #2 color gold vs white-red
    drawKoi(755, 620, 1.05, -2.5, has(7) ? '#f7f7f7' : '#f7c548', '#e64c3c')

    // Dragonfly top-center (Diff 8: dragonfly missing)
    if (!has(8)) {
      ctx.save()
      ctx.translate(505, 125)
      ctx.rotate(-0.3)
      ctx.fillStyle = 'rgba(180, 245, 255, 0.72)'
      ctx.beginPath()
      ctx.ellipse(-18, -10, 24, 6, -0.2, 0, Math.PI * 2)
      ctx.ellipse(18, -10, 24, 6, 0.2, 0, Math.PI * 2)
      ctx.ellipse(-15, 4, 20, 5, 0.2, 0, Math.PI * 2)
      ctx.ellipse(15, 4, 20, 5, -0.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#4adbc8'
      roundRect(ctx, -3, -16, 6, 48, 3)
      ctx.fill()
      ctx.restore()
    }

    // Frog sitting on right lily pad (Diff 9: frog present vs missing)
    if (!has(9)) {
      ctx.save()
      ctx.translate(795, 385)
      ctx.fillStyle = '#62c462'
      ctx.beginPath()
      ctx.ellipse(0, 6, 24, 18, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(-10, -10, 9, 0, Math.PI * 2)
      ctx.arc(10, -10, 9, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#111'
      ctx.beginPath()
      ctx.arc(-10, -11, 4, 0, Math.PI * 2)
      ctx.arc(10, -11, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // Scene 3: Herbalist's Apothecary Desk
  function renderApothecary(ctx, has) {
    const bg = ctx.createLinearGradient(0, 0, 0, 768)
    bg.addColorStop(0, '#1c1816')
    bg.addColorStop(0.62, '#2d241e')
    bg.addColorStop(1, '#3e2d21')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 768)

    // Wooden shelves
    ctx.fillStyle = '#4d3526'
    ctx.fillRect(60, 210, 904, 22)
    ctx.fillRect(60, 395, 904, 22)
    // Desk surface
    ctx.fillStyle = '#5c3f2c'
    ctx.fillRect(0, 550, 1024, 218)
    ctx.fillStyle = '#422b1d'
    ctx.fillRect(0, 550, 1024, 12)

    function drawBottle(x, y, w, h, liquidCol, cork = true) {
      ctx.save()
      ctx.fillStyle = 'rgba(210, 245, 235, 0.16)'
      roundRect(ctx, x - w / 2, y - h, w, h, 14)
      ctx.fill()
      ctx.strokeStyle = 'rgba(235, 248, 242, 0.45)'
      ctx.lineWidth = 2.5
      ctx.stroke()
      // liquid
      ctx.fillStyle = liquidCol
      roundRect(ctx, x - w / 2 + 5, y - h * 0.62, w - 10, h * 0.57, 9)
      ctx.fill()
      // neck
      ctx.fillStyle = 'rgba(210, 245, 235, 0.22)'
      ctx.fillRect(x - w * 0.22, y - h - 22, w * 0.44, 24)
      if (cork) {
        ctx.fillStyle = '#b98955'
        roundRect(ctx, x - w * 0.2, y - h - 34, w * 0.4, 16, 4)
        ctx.fill()
      }
      ctx.restore()
    }

    // Top shelf bottles
    // Diff 0: Bottle 1 liquid green vs magenta
    drawBottle(165, 210, 62, 104, has(0) ? '#d95b9a' : '#42c48c')
    drawBottle(275, 210, 54, 88, '#58a8e6')
    // Diff 1: Bottle 3 missing cork
    drawBottle(385, 210, 68, 114, '#e6b145', !has(1))

    // Hanging dried lavender bundles top-right (Diff 2: 3 bundles vs 2 bundles)
    const bundleXs = has(2) ? [635, 765] : [635, 765, 895]
    for (const bx of bundleXs) {
      ctx.strokeStyle = '#5c8c58'
      ctx.lineWidth = 3
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath()
        ctx.moveTo(bx, 40)
        ctx.lineTo(bx + i * 10, 175)
        ctx.stroke()
        ctx.fillStyle = '#a87de8'
        ctx.beginPath()
        ctx.ellipse(bx + i * 10, 165, 6, 18, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#d9b56c'
      ctx.fillRect(bx - 16, 62, 32, 9)
    }

    // Middle shelf
    // Diff 3: Glowing crystal jar left
    drawBottle(190, 395, 80, 112, has(3) ? '#4b5c58' : '#7ef5d4')
    // Diff 4: Brass scale on middle shelf tilted
    ctx.save()
    ctx.translate(495, 395)
    ctx.fillStyle = '#cfa048'
    ctx.fillRect(-45, -14, 90, 14)
    ctx.fillRect(-7, -125, 14, 112)
    ctx.save()
    ctx.translate(0, -112)
    ctx.rotate(has(4) ? 0.22 : -0.05)
    ctx.fillRect(-86, -4, 172, 8)
    ctx.strokeStyle = '#e5bd6c'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-76, 4)
    ctx.lineTo(-96, 56)
    ctx.moveTo(-76, 4)
    ctx.lineTo(-56, 56)
    ctx.moveTo(76, 4)
    ctx.lineTo(56, 56)
    ctx.moveTo(76, 4)
    ctx.lineTo(96, 56)
    ctx.stroke()
    ctx.fillStyle = '#e5bd6c'
    ctx.beginPath()
    ctx.arc(-76, 56, 26, 0, Math.PI)
    ctx.arc(76, 56, 26, 0, Math.PI)
    ctx.fill()
    ctx.restore()
    ctx.restore()

    // Middle shelf right: Terrarium dome (Diff 5: mushroom inside terrarium)
    ctx.fillStyle = '#3d2c22'
    roundRect(ctx, 735, 376, 150, 19, 6)
    ctx.fill()
    ctx.fillStyle = 'rgba(195, 245, 225, 0.14)'
    ctx.beginPath()
    ctx.arc(810, 376, 68, Math.PI, 0)
    ctx.fill()
    ctx.strokeStyle = 'rgba(235, 250, 240, 0.45)'
    ctx.lineWidth = 2.5
    ctx.stroke()
    drawLeaf(ctx, 795, 374, 48, 14, -1.9, '#39b574')
    drawLeaf(ctx, 815, 374, 52, 14, -1.1, '#2f9660')
    if (!has(5)) {
      ctx.fillStyle = '#f2e8d5'
      ctx.fillRect(822, 344, 10, 30)
      ctx.fillStyle = '#e85d5d'
      ctx.beginPath()
      ctx.arc(827, 344, 18, Math.PI, 0)
      ctx.fill()
    }

    // Desk: Open botanical sketchbook center (Diff 6: drawn flower color gold vs blue)
    ctx.fillStyle = '#efe5cf'
    roundRect(ctx, 325, 565, 340, 165, 8)
    ctx.fill()
    ctx.strokeStyle = '#998260'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(495, 565)
    ctx.lineTo(495, 730)
    ctx.stroke()
    drawFlower(ctx, 412, 645, 34, 6, has(6) ? '#4f9be8' : '#e8b339', '#6e4526')
    ctx.strokeStyle = '#735c40'
    ctx.lineWidth = 2
    for (let y = 595; y < 705; y += 18) {
      ctx.beginPath()
      ctx.moveTo(520, y)
      ctx.lineTo(638, y)
      ctx.stroke()
    }

    // Mortar & pestle left (Diff 7: pestle missing)
    if (!has(7)) {
      ctx.save()
      ctx.translate(182, 608)
      ctx.rotate(0.45)
      ctx.fillStyle = '#9ca8a3'
      roundRect(ctx, -10, -56, 20, 74, 9)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = '#7e8c87'
    ctx.beginPath()
    ctx.arc(165, 622, 58, 0, Math.PI)
    ctx.fill()
    ctx.fillStyle = '#62706b'
    ctx.fillRect(128, 676, 74, 18)

    // Wax candle right (Diff 8: candle flame lit vs unlit)
    ctx.fillStyle = '#f2e4c4'
    roundRect(ctx, 792, 540, 44, 130, 8)
    ctx.fill()
    ctx.fillStyle = '#cfa048'
    roundRect(ctx, 770, 668, 88, 16, 6)
    ctx.fill()
    if (!has(8)) {
      ctx.fillStyle = '#ffbe42'
      ctx.beginPath()
      ctx.ellipse(814, 514, 12, 24, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff5b8'
      ctx.beginPath()
      ctx.ellipse(814, 520, 6, 12, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    // Quill pen bottom-right (Diff 9: feather color white vs crimson)
    ctx.save()
    ctx.translate(918, 668)
    ctx.rotate(-0.55)
    ctx.fillStyle = has(9) ? '#d94c5c' : '#f4f0e8'
    ctx.beginPath()
    ctx.ellipse(0, -45, 16, 52, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#c49d56'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 26)
    ctx.lineTo(0, -90)
    ctx.stroke()
    ctx.restore()
  }

  // Scene 4: Glowing Mushroom Glade
  function renderMushroomGlade(ctx, has) {
    const bg = ctx.createLinearGradient(0, 0, 0, 768)
    bg.addColorStop(0, '#071421')
    bg.addColorStop(0.55, '#0f2b36')
    bg.addColorStop(1, '#091f1a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 768)

    // Crescent Moon top-right (Diff 0: full moon vs crescent)
    ctx.fillStyle = '#f7ebc1'
    ctx.beginPath()
    ctx.arc(845, 118, 48, 0, Math.PI * 2)
    ctx.fill()
    if (!has(0)) {
      ctx.fillStyle = '#091826'
      ctx.beginPath()
      ctx.arc(864, 108, 42, 0, Math.PI * 2)
      ctx.fill()
    }

    // Forest silhouettes
    ctx.fillStyle = '#0b1e24'
    for (const tx of [95, 290, 560, 740, 940]) {
      ctx.fillRect(tx - 24, 0, 48, 560)
    }

    // Mossy hills
    ctx.fillStyle = '#13382c'
    ctx.beginPath()
    ctx.ellipse(280, 650, 420, 180, 0, 0, Math.PI * 2)
    ctx.ellipse(780, 680, 440, 190, 0, 0, Math.PI * 2)
    ctx.fill()

    // Glowing stream center
    ctx.fillStyle = '#256c78'
    ctx.beginPath()
    ctx.moveTo(475, 530)
    ctx.quadraticCurveTo(540, 635, 420, 768)
    ctx.lineTo(585, 768)
    ctx.quadraticCurveTo(640, 640, 540, 530)
    ctx.closePath()
    ctx.fill()

    function mushroom(x, y, stemH, capR, capCol, spotCol, spots = 5) {
      ctx.save()
      ctx.fillStyle = '#e9dec7'
      roundRect(ctx, x - capR * 0.24, y - stemH, capR * 0.48, stemH, 12)
      ctx.fill()
      ctx.fillStyle = capCol
      ctx.beginPath()
      ctx.ellipse(x, y - stemH, capR, capR * 0.62, 0, Math.PI, 0)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = spotCol
      for (let i = 0; i < spots; i++) {
        const sx = x - capR * 0.65 + (i / Math.max(1, spots - 1)) * capR * 1.3
        const sy = y - stemH - capR * 0.25 - (i % 2) * capR * 0.16
        ctx.beginPath()
        ctx.arc(sx, sy, capR * 0.1, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Giant Mushroom Left (Diff 1: cap color red vs teal)
    mushroom(220, 590, 165, 118, has(1) ? '#2db8a8' : '#d94b54', '#fff5de', 5)
    // Diff 2: small mushroom next to giant left missing
    if (!has(2)) {
      mushroom(355, 615, 78, 52, '#f0944d', '#fff6dc', 3)
    }

    // Center-right glowing blue mushroom (Diff 3: spot count / glow halo)
    mushroom(690, 575, 145, 98, '#3f8cff', has(3) ? '#ffde70' : '#ccf6ff', 4)

    // Right mushroom (Diff 4: color purple vs coral)
    mushroom(860, 625, 105, 72, has(4) ? '#f2796b' : '#9c63e6', '#f7ecff', 4)

    // Owl perched on branch top-left (Diff 5: owl missing)
    ctx.strokeStyle = '#182b2e'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(0, 225)
    ctx.quadraticCurveTo(150, 215, 265, 250)
    ctx.stroke()
    if (!has(5)) {
      ctx.save()
      ctx.translate(175, 182)
      ctx.fillStyle = '#8a6c54'
      ctx.beginPath()
      ctx.ellipse(0, 8, 28, 36, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffdf78'
      ctx.beginPath()
      ctx.arc(-10, -4, 8, 0, Math.PI * 2)
      ctx.arc(10, -4, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#111'
      ctx.beginPath()
      ctx.arc(-10, -4, 3.5, 0, Math.PI * 2)
      ctx.arc(10, -4, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Fireflies (Diff 6: big golden firefly center-top missing)
    const flies = [[145, 340], [395, 290], [630, 310], [780, 370], [925, 295]]
    for (const [fx, fy] of flies) {
      ctx.fillStyle = 'rgba(255, 236, 138, 0.85)'
      ctx.beginPath()
      ctx.arc(fx, fy, 5, 0, Math.PI * 2)
      ctx.fill()
    }
    if (!has(6)) {
      const fg = ctx.createRadialGradient(512, 235, 4, 512, 235, 32)
      fg.addColorStop(0, '#fff9c4')
      fg.addColorStop(1, 'rgba(255, 235, 120, 0)')
      ctx.fillStyle = fg
      ctx.beginPath()
      ctx.arc(512, 235, 32, 0, Math.PI * 2)
      ctx.fill()
    }

    // Fern cluster bottom-left (Diff 7: golden flower on fern)
    for (let i = 0; i < 5; i++) {
      drawLeaf(ctx, 115, 710, 115, 24, -2.1 + i * 0.35, '#25875c', '#74e3b0')
    }
    if (!has(7)) {
      drawFlower(ctx, 132, 648, 22, 5, '#ffe070', '#ffffff')
    }

    // Snail on mossy stone bottom-center-right (Diff 8: snail present vs missing)
    ctx.fillStyle = '#475e59'
    ctx.beginPath()
    ctx.ellipse(655, 705, 62, 26, 0, 0, Math.PI * 2)
    ctx.fill()
    if (!has(8)) {
      ctx.fillStyle = '#d9b589'
      ctx.beginPath()
      ctx.ellipse(655, 676, 26, 9, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#b86f46'
      ctx.beginPath()
      ctx.arc(648, 665, 17, 0, Math.PI * 2)
      ctx.fill()
    }

    // Hanging glowing vine top-center (Diff 9: color cyan vs pink)
    ctx.strokeStyle = '#2d8267'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(410, 0)
    ctx.quadraticCurveTo(430, 95, 395, 175)
    ctx.stroke()
    ctx.fillStyle = has(9) ? '#ff8ec7' : '#7ef9ff'
    for (const [bx, by] of [[414, 65], [418, 115], [402, 165]]) {
      ctx.beginPath()
      ctx.arc(bx, by, 9, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Scene 5: Arid Cactus Pavilion
  function renderCactusPavilion(ctx, has) {
    const sky = ctx.createLinearGradient(0, 0, 0, 560)
    sky.addColorStop(0, '#46263d')
    sky.addColorStop(0.55, '#a85148')
    sky.addColorStop(1, '#e89d58')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1024, 768)

    // Desert sun (Diff 0: sun size / ring)
    ctx.fillStyle = '#ffe594'
    ctx.beginPath()
    ctx.arc(512, 175, has(0) ? 74 : 52, 0, Math.PI * 2)
    ctx.fill()

    // Terracotta archway
    ctx.fillStyle = '#8c4434'
    ctx.fillRect(0, 0, 1024, 92)
    ctx.fillRect(0, 0, 74, 768)
    ctx.fillRect(950, 0, 74, 768)
    ctx.strokeStyle = '#c46c4e'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(512, 340, 438, Math.PI, 0)
    ctx.stroke()

    // Sand floor
    const sand = ctx.createLinearGradient(0, 500, 0, 768)
    sand.addColorStop(0, '#c98850')
    sand.addColorStop(1, '#8c5330')
    ctx.fillStyle = sand
    ctx.fillRect(0, 500, 1024, 268)

    // Tall Saguaro Left (Diff 1: missing right arm)
    ctx.fillStyle = '#2c7d55'
    roundRect(ctx, 185, 235, 58, 315, 28)
    ctx.fill()
    roundRect(ctx, 128, 315, 64, 38, 18)
    ctx.fill()
    roundRect(ctx, 128, 255, 38, 92, 18)
    ctx.fill()
    if (!has(1)) {
      roundRect(ctx, 236, 355, 64, 38, 18)
      ctx.fill()
      roundRect(ctx, 264, 285, 38, 102, 18)
      ctx.fill()
    }
    // Diff 2: Cactus flower on top of Saguaro
    if (!has(2)) {
      drawFlower(ctx, 214, 230, 22, 6, '#ff6b8b', '#ffe670')
    }

    // Barrel cactus center-left (Diff 3: pot stripe color)
    ctx.fillStyle = '#339462'
    ctx.beginPath()
    ctx.arc(395, 498, 56, 0, Math.PI * 2)
    ctx.fill()
    drawPot(ctx, 395, 535, 114, 76, '#b85035', '#d66b4c')
    ctx.fillStyle = has(3) ? '#4ac4d6' : '#f5d276'
    ctx.fillRect(354, 565, 82, 14)

    // Prickly pear center-right (Diff 4: extra upper pad)
    ctx.fillStyle = '#3aa36a'
    ctx.beginPath()
    ctx.ellipse(620, 485, 44, 58, -0.1, 0, Math.PI * 2)
    ctx.ellipse(575, 412, 32, 42, -0.4, 0, Math.PI * 2)
    ctx.fill()
    if (!has(4)) {
      ctx.beginPath()
      ctx.ellipse(668, 405, 34, 44, 0.35, 0, Math.PI * 2)
      ctx.fill()
    }
    drawPot(ctx, 620, 532, 110, 74, '#36688a', '#5289ad')

    // Tall columnar cactus right (Diff 5: color green vs blue-green)
    ctx.fillStyle = has(5) ? '#3c9699' : '#2f8252'
    roundRect(ctx, 800, 275, 56, 265, 26)
    ctx.fill()
    roundRect(ctx, 756, 355, 42, 185, 20)
    ctx.fill()
    drawPot(ctx, 810, 525, 128, 80, '#c4663b', '#de8054')

    // Hanging macrame pot top-left (Diff 6: missing tassel)
    ctx.strokeStyle = '#f2e0c4'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(315, 90)
    ctx.lineTo(315, 185)
    ctx.stroke()
    drawPot(ctx, 315, 190, 74, 48, '#e8d7bc', '#f7ebd7')
    if (!has(6)) {
      ctx.fillStyle = '#e87e54'
      ctx.beginPath()
      ctx.moveTo(315, 240)
      ctx.lineTo(302, 282)
      ctx.lineTo(328, 282)
      ctx.closePath()
      ctx.fill()
    }

    // Patterned rug bottom-center (Diff 7: diamond motif color)
    ctx.fillStyle = '#a83c3c'
    roundRect(ctx, 300, 646, 424, 92, 10)
    ctx.fill()
    ctx.fillStyle = has(7) ? '#59d4c4' : '#f2c864'
    for (let x = 355; x <= 670; x += 78) {
      ctx.beginPath()
      ctx.moveTo(x, 666)
      ctx.lineTo(x + 26, 692)
      ctx.lineTo(x, 718)
      ctx.lineTo(x - 26, 692)
      ctx.closePath()
      ctx.fill()
    }

    // Desert lizard on sand bottom-left (Diff 8: lizard missing)
    if (!has(8)) {
      ctx.save()
      ctx.translate(182, 668)
      ctx.fillStyle = '#e69d3c'
      ctx.beginPath()
      ctx.ellipse(0, 0, 34, 11, -0.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(34, -5, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#e69d3c'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(-30, 4)
      ctx.quadraticCurveTo(-62, 14, -76, -4)
      ctx.stroke()
      ctx.restore()
    }

    // Birds flying top-right (Diff 9: 3 birds vs 1 bird)
    const birds = has(9) ? [[715, 175]] : [[715, 175], [768, 152], [810, 195]]
    ctx.strokeStyle = '#3d1e2b'
    ctx.lineWidth = 3.5
    for (const [bx, by] of birds) {
      ctx.beginPath()
      ctx.moveTo(bx - 16, by)
      ctx.quadraticCurveTo(bx - 8, by - 12, bx, by)
      ctx.quadraticCurveTo(bx + 8, by - 12, bx + 16, by)
      ctx.stroke()
    }
  }

  // Scene 6: Butterfly Pavilion
  function renderButterflyPavilion(ctx, has) {
    const bg = ctx.createLinearGradient(0, 0, 0, 768)
    bg.addColorStop(0, '#14394a')
    bg.addColorStop(0.55, '#25606e')
    bg.addColorStop(1, '#163d34')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 768)

    // Garden archway
    ctx.strokeStyle = '#dce8e4'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.arc(512, 370, 330, Math.PI, 0)
    ctx.lineTo(842, 620)
    ctx.moveTo(182, 370)
    ctx.lineTo(182, 620)
    ctx.stroke()

    // Lawn
    ctx.fillStyle = '#1d543c'
    ctx.fillRect(0, 560, 1024, 208)

    // Ornate bench center (Diff 0: bench color ivory vs teal)
    ctx.fillStyle = has(0) ? '#4ba8a8' : '#efeae0'
    roundRect(ctx, 322, 465, 380, 26, 8)
    ctx.fill()
    roundRect(ctx, 338, 520, 348, 22, 6)
    ctx.fill()
    ctx.fillRect(352, 465, 16, 130)
    ctx.fillRect(656, 465, 16, 130)

    // Birdcage hanging top-left (Diff 1: birdcage missing)
    if (!has(1)) {
      ctx.strokeStyle = '#e5c678'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(155, 0)
      ctx.lineTo(155, 130)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(155, 185, 52, Math.PI, 0)
      ctx.lineTo(207, 255)
      ctx.lineTo(103, 255)
      ctx.closePath()
      ctx.stroke()
    }

    // Hydrangea bushes left & right
    // Diff 2: Left hydrangea blue vs pink
    for (const [hx, hy] of [[150, 520], [195, 545], [115, 558]]) {
      drawFlower(ctx, hx, hy, 32, 6, has(2) ? '#f799c4' : '#7ac6ff', '#ffffff')
    }
    // Diff 3: Right hydrangea extra blossom
    drawFlower(ctx, 845, 520, 34, 6, '#c89eff', '#fff6cc')
    drawFlower(ctx, 895, 555, 30, 6, '#b584f7', '#fff6cc')
    if (!has(3)) {
      drawFlower(ctx, 795, 560, 30, 6, '#d9b8ff', '#fff6cc')
    }

    // Tulip row bottom
    const tulipCols = ['#ff6e7f', '#ffd25a', '#ff8fb8', '#ffa45b', '#ff6e7f', '#ffd25a']
    for (let i = 0; i < tulipCols.length; i++) {
      const tx = 180 + i * 132
      // Diff 4: 4th tulip color orange vs purple
      const col = i === 3 && has(4) ? '#a67cff' : tulipCols[i]
      ctx.strokeStyle = '#38a869'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(tx, 740)
      ctx.lineTo(tx, 650)
      ctx.stroke()
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(tx, 648, 22, 0, Math.PI)
      ctx.lineTo(tx - 22, 622)
      ctx.lineTo(tx - 8, 636)
      ctx.lineTo(tx, 616)
      ctx.lineTo(tx + 8, 636)
      ctx.lineTo(tx + 22, 622)
      ctx.closePath()
      ctx.fill()
    }

    // Butterflies everywhere (5 differences!)
    // Diff 5: Top-center Monarch butterfly missing
    if (!has(5)) drawButterfly(ctx, 512, 160, 1.5, '#ff8c38', '#fff0b8', -0.15)
    // Diff 6: Left-mid Morpho butterfly color blue vs lime
    drawButterfly(ctx, 315, 290, 1.4, has(6) ? '#84f078' : '#42b8ff', '#ffffff', 0.35)
    // Diff 7: Right-top butterfly missing
    if (!has(7)) drawButterfly(ctx, 755, 215, 1.35, '#ff82b8', '#ffe994', -0.4)
    // Diff 8: Butterfly above right of bench flipped
    drawButterfly(ctx, 645, 375, 1.25, '#ffd754', '#ffffff', has(8) ? 0.55 : -0.45)
    // Diff 9: Sun hat on bench missing
    if (!has(9)) {
      ctx.fillStyle = '#f2d394'
      ctx.beginPath()
      ctx.ellipse(412, 505, 52, 18, -0.08, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(412, 498, 26, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#d9596d'
      ctx.fillRect(387, 490, 50, 8)
    }
  }

  // Scene 7: Autumn Tea Garden
  function renderAutumnTea(ctx, has) {
    const bg = ctx.createLinearGradient(0, 0, 0, 768)
    bg.addColorStop(0, '#2b161c')
    bg.addColorStop(0.55, '#542626')
    bg.addColorStop(1, '#261412')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 768)

    // Bamboo fence background
    ctx.fillStyle = '#6e5c3a'
    for (let x = 40; x < 1024; x += 58) {
      ctx.fillRect(x, 120, 16, 400)
    }
    ctx.fillStyle = '#524328'
    ctx.fillRect(0, 240, 1024, 16)
    ctx.fillRect(0, 410, 1024, 16)

    // Hanging paper lanterns top
    function lantern(x, y, col, stripe) {
      ctx.strokeStyle = '#221410'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, y - 44)
      ctx.stroke()
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.ellipse(x, y, 42, 48, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = stripe
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.ellipse(x, y, 22, 48, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#2a1a14'
      ctx.fillRect(x - 18, y - 50, 36, 9)
      ctx.fillRect(x - 18, y + 42, 36, 9)
    }
    // Diff 0: Left lantern orange vs ivory
    lantern(220, 130, has(0) ? '#f7eed7' : '#f27844', '#a83c1e')
    // Diff 1: Center lantern missing
    if (!has(1)) lantern(512, 112, '#f5a942', '#b8621c')
    lantern(810, 134, '#e8584a', '#8c221b')

    // Wooden verandah table
    ctx.fillStyle = '#4a2e20'
    ctx.fillRect(0, 505, 1024, 263)
    ctx.fillStyle = '#633f2c'
    roundRect(ctx, 180, 540, 664, 175, 16)
    ctx.fill()

    // Ceramic Teapot (Diff 2: teapot color jade vs dark crimson)
    ctx.save()
    ctx.translate(455, 595)
    ctx.fillStyle = has(2) ? '#9e353d' : '#3d8a7a'
    ctx.beginPath()
    ctx.ellipse(0, 0, 68, 52, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#241812'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.arc(0, -34, 52, Math.PI, 0)
    ctx.stroke()
    ctx.fillStyle = has(2) ? '#b84850' : '#4fa694'
    ctx.beginPath()
    ctx.moveTo(58, -10)
    ctx.lineTo(106, -34)
    ctx.lineTo(102, -16)
    ctx.lineTo(62, 12)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, -54, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Steam rising from teapot (Diff 3: steam missing)
    if (!has(3)) {
      ctx.strokeStyle = 'rgba(255, 245, 232, 0.55)'
      ctx.lineWidth = 4
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath()
        ctx.moveTo(558 + i * 14, 550)
        ctx.quadraticCurveTo(548 + i * 14, 515, 566 + i * 14, 480)
        ctx.stroke()
      }
    }

    // Two teacups right (Diff 4: second teacup missing)
    function cup(x, y, col) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(x, y, 28, 0, Math.PI)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#c8e082'
      ctx.beginPath()
      ctx.ellipse(x, y, 24, 7, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    cup(645, 622, '#e6d8c3')
    if (!has(4)) cup(732, 646, '#e6d8c3')

    // Plate of wagashi sweets bottom-left of tray (Diff 5: sweet color pink vs matcha)
    ctx.fillStyle = '#2b2421'
    ctx.beginPath()
    ctx.ellipse(295, 646, 64, 28, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = has(5) ? '#7ec468' : '#f294a8'
    ctx.beginPath()
    ctx.arc(282, 636, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f5d47a'
    ctx.beginPath()
    ctx.arc(315, 642, 16, 0, Math.PI * 2)
    ctx.fill()

    // Bonsai tree left (Diff 6: bonsai pot color navy vs terracotta)
    drawPot(ctx, 130, 448, 128, 56, has(6) ? '#b85a3a' : '#2d4b6e', '#3d5e85')
    ctx.strokeStyle = '#5c3c29'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(130, 444)
    ctx.quadraticCurveTo(105, 385, 145, 335)
    ctx.stroke()
    for (const [cx, cy, r] of [[105, 345, 42], [155, 315, 48], [190, 355, 36]]) {
      ctx.fillStyle = '#d94c38'
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Maple branch top-right (Diff 7: golden maple leaf cluster)
    ctx.strokeStyle = '#3d2219'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.moveTo(1024, 270)
    ctx.quadraticCurveTo(860, 295, 740, 340)
    ctx.stroke()
    drawFlower(ctx, 885, 290, 34, 5, '#e64c35', '#b82e1d')
    drawFlower(ctx, 790, 326, 30, 5, has(7) ? '#f7c848' : '#e64c35', '#b82e1d')

    // Falling maple leaves (Diff 8: leaf near center-left missing)
    if (!has(8)) drawFlower(ctx, 355, 330, 24, 5, '#f26a3d', '#c93e1a', 0.4)
    // Diff 9: Golden bell chime top-left missing
    if (!has(9)) {
      ctx.fillStyle = '#8ad4e8'
      ctx.beginPath()
      ctx.arc(92, 165, 22, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f25c5c'
      ctx.fillRect(84, 192, 16, 56)
    }
  }

  // Scene 8: Nocturnal Bioluminescent Dome
  function renderBiolumDome(ctx, has) {
    const bg = ctx.createLinearGradient(0, 0, 0, 768)
    bg.addColorStop(0, '#04091a')
    bg.addColorStop(0.55, '#0b1e36')
    bg.addColorStop(1, '#071424')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 768)

    // Starry sky inside glass dome
    const rnd = mulberry32(808)
    ctx.fillStyle = '#e8f7ff'
    for (let i = 0; i < 65; i++) {
      const sx = rnd() * 1024
      const sy = rnd() * 420
      const sr = 0.8 + rnd() * 2.2
      ctx.beginPath()
      ctx.arc(sx, sy, sr, 0, Math.PI * 2)
      ctx.fill()
    }

    // Geodesic dome lines
    ctx.strokeStyle = 'rgba(130, 225, 245, 0.22)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(512, 470, 445, Math.PI, 0)
    ctx.stroke()
    for (let a = 0; a <= 6; a++) {
      const ang = Math.PI + (a * Math.PI) / 6
      ctx.beginPath()
      ctx.moveTo(512, 470)
      ctx.lineTo(512 + Math.cos(ang) * 445, 470 + Math.sin(ang) * 445)
      ctx.stroke()
    }

    // Pedestal floor
    ctx.fillStyle = '#0d2238'
    ctx.fillRect(0, 520, 1024, 248)

    // Glowing moonflowers center (Diff 0: center flower cyan vs magenta)
    const glow = ctx.createRadialGradient(512, 360, 10, 512, 360, 175)
    glow.addColorStop(0, has(0) ? 'rgba(245, 110, 210, 0.45)' : 'rgba(90, 245, 235, 0.45)')
    glow.addColorStop(1, 'rgba(90, 245, 235, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(512, 360, 175, 0, Math.PI * 2)
    ctx.fill()

    drawPot(ctx, 512, 500, 148, 86, '#1a3854', '#2b557a')
    ctx.strokeStyle = '#33a8a8'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(512, 496)
    ctx.lineTo(512, 340)
    ctx.stroke()
    drawFlower(ctx, 512, 340, 54, 7, has(0) ? '#ff8ee2' : '#7ef9f2', '#ffffff')
    // Diff 1: Left moonflower bud missing
    if (!has(1)) drawFlower(ctx, 418, 415, 32, 6, '#96f7ff', '#ffffff')
    // Diff 2: Right moonflower bud color gold vs cyan
    drawFlower(ctx, 608, 412, 32, 6, has(2) ? '#ffe278' : '#96f7ff', '#ffffff')

    // Crystal cluster left (Diff 3: tall crystal missing)
    ctx.fillStyle = '#5ce6ff'
    ctx.beginPath()
    ctx.moveTo(150, 575)
    ctx.lineTo(175, 445)
    ctx.lineTo(205, 575)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#82a8ff'
    ctx.beginPath()
    ctx.moveTo(195, 575)
    ctx.lineTo(235, 475)
    ctx.lineTo(255, 575)
    ctx.closePath()
    ctx.fill()
    if (!has(3)) {
      ctx.fillStyle = '#b38eff'
      ctx.beginPath()
      ctx.moveTo(118, 575)
      ctx.lineTo(132, 495)
      ctx.lineTo(156, 575)
      ctx.closePath()
      ctx.fill()
    }

    // Crystal cluster right (Diff 4: color violet vs emerald)
    ctx.fillStyle = has(4) ? '#5cf2a8' : '#b278ff'
    ctx.beginPath()
    ctx.moveTo(790, 575)
    ctx.lineTo(825, 430)
    ctx.lineTo(860, 575)
    ctx.closePath()
    ctx.fill()

    // Firefly jars on floor (Diff 5: left jar lit vs dark)
    function jar(x, y, lit) {
      ctx.fillStyle = 'rgba(200, 240, 255, 0.16)'
      roundRect(ctx, x - 26, y - 64, 52, 64, 12)
      ctx.fill()
      ctx.strokeStyle = 'rgba(180, 235, 255, 0.5)'
      ctx.lineWidth = 2.5
      ctx.stroke()
      if (lit) {
        ctx.fillStyle = '#fff08a'
        ctx.beginPath()
        ctx.arc(x - 6, y - 34, 5, 0, Math.PI * 2)
        ctx.arc(x + 8, y - 22, 4, 0, Math.PI * 2)
        ctx.arc(x, y - 46, 3.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    jar(318, 650, !has(5))
    // Diff 6: right jar missing
    if (!has(6)) jar(710, 655, true)

    // Luminous moths top (Diff 7: left moth missing)
    if (!has(7)) drawButterfly(ctx, 275, 215, 1.35, '#8ef7ff', '#ffffff', 0.2)
    // Diff 8: right moth color gold vs lilac
    drawButterfly(ctx, 765, 225, 1.35, has(8) ? '#d69cff' : '#ffe37a', '#ffffff', -0.25)

    // Shooting star top-center (Diff 9: shooting star missing)
    if (!has(9)) {
      const sg = ctx.createLinearGradient(440, 95, 580, 145)
      sg.addColorStop(0, 'rgba(255,255,255,0)')
      sg.addColorStop(1, '#ffffff')
      ctx.strokeStyle = sg
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(440, 95)
      ctx.lineTo(580, 145)
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(580, 145, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const SCENES = [
    {
      id: 'conservatory',
      title: '유리 온실의 아침',
      desc: '아침 햇살이 스며드는 빅토리아 양식 온실에서 미세한 변화를 찾아보세요.',
      render: renderConservatory,
      differences: [
        { x: 512, y: 118, r: 50, label: '스테인드글라스 장미창 색' },
        { x: 210, y: 252, r: 46, label: '매달린 화분의 덩굴' },
        { x: 830, y: 207, r: 46, label: '황동 랜턴의 불빛' },
        { x: 210, y: 440, r: 54, label: '몬스테라 화분 색상' },
        { x: 432, y: 435, r: 54, label: '황동 물뿌리개 방향' },
        { x: 682, y: 336, r: 40, label: '난초 꽃송이 개수' },
        { x: 892, y: 316, r: 42, label: '고사리 위의 황금 나비' },
        { x: 355, y: 215, r: 44, label: '날아가는 나비 색상' },
        { x: 340, y: 538, r: 46, label: '책 더미 맨 위의 붉은 책' },
        { x: 652, y: 684, r: 44, label: '고양이 목의 방울' },
      ],
    },
    {
      id: 'lotus-pond',
      title: '연못의 수련 정원',
      desc: '고요한 연못 위 수련과 비단잉어 사이에 숨어 있는 차이를 발견하세요.',
      render: renderLotusPond,
      differences: [
        { x: 259, y: 64, r: 46, label: '나무 데크 위의 등불' },
        { x: 883, y: 156, r: 44, label: '석등 안의 불빛' },
        { x: 465, y: 395, r: 50, label: '중앙의 작은 연잎' },
        { x: 205, y: 305, r: 48, label: '왼쪽 수련 꽃 색상' },
        { x: 265, y: 580, r: 46, label: '아래쪽 분홍 수련' },
        { x: 565, y: 590, r: 46, label: '오른쪽 아래 수련 색상' },
        { x: 435, y: 495, r: 54, label: '주황 비단잉어의 방향' },
        { x: 755, y: 620, r: 52, label: '오른쪽 비단잉어 색상' },
        { x: 505, y: 125, r: 44, label: '물 위의 잠자리' },
        { x: 795, y: 385, r: 44, label: '연잎 위의 청개구리' },
      ],
    },
    {
      id: 'apothecary',
      title: '허브 약초사의 책상',
      desc: '향긋한 라벤더와 유리 약병이 가득한 약초사의 작업대를 살펴보세요.',
      render: renderApothecary,
      differences: [
        { x: 165, y: 170, r: 48, label: '왼쪽 첫 번째 약병 색상' },
        { x: 385, y: 80, r: 42, label: '세 번째 약병 코르크 마개' },
        { x: 895, y: 135, r: 50, label: '오른쪽 끝 라벤더 다발' },
        { x: 190, y: 345, r: 50, label: '중간 선반 발광 약병' },
        { x: 495, y: 315, r: 56, label: '황동 천칭 저울의 기울기' },
        { x: 827, y: 352, r: 42, label: '테라리움 안의 버섯' },
        { x: 412, y: 645, r: 48, label: '스케치북 속 꽃 색깔' },
        { x: 185, y: 585, r: 46, label: '돌절구의 절굿공이' },
        { x: 814, y: 516, r: 44, label: '밀랍 양초의 불꽃' },
        { x: 912, y: 635, r: 48, label: '깃털 펜의 색상' },
      ],
    },
    {
      id: 'mushroom-glade',
      title: '버섯 요정의 숲길',
      desc: '달빛과 반딧불이가 반짝이는 신비로운 버섯 숲속을 탐색해 보세요.',
      render: renderMushroomGlade,
      differences: [
        { x: 845, y: 118, r: 52, label: '밤하늘의 달 모양' },
        { x: 220, y: 405, r: 62, label: '거대 버섯 갓의 색상' },
        { x: 355, y: 565, r: 48, label: '작은 주황 버섯' },
        { x: 690, y: 415, r: 56, label: '푸른 버섯의 반점 색상' },
        { x: 860, y: 505, r: 52, label: '오른쪽 버섯 갓 색상' },
        { x: 175, y: 185, r: 48, label: '나뭇가지 위의 부엉이' },
        { x: 512, y: 235, r: 46, label: '중앙의 황금 반딧불이' },
        { x: 132, y: 648, r: 44, label: '고사리 위의 노란 꽃' },
        { x: 652, y: 670, r: 44, label: '이끼 돌 위의 달팽이' },
        { x: 412, y: 115, r: 46, label: '발광 덩굴 열매 색상' },
      ],
    },
    {
      id: 'cactus-pavilion',
      title: '선인장 사막 온실',
      desc: '따뜻한 테라코타 아치 아래 피어난 사막 식물들의 차이를 찾아보세요.',
      render: renderCactusPavilion,
      differences: [
        { x: 512, y: 175, r: 56, label: '사막 태양의 크기' },
        { x: 274, y: 335, r: 48, label: '사와로 선인장 오른쪽 팔' },
        { x: 214, y: 230, r: 42, label: '선인장 꼭대기 꽃' },
        { x: 395, y: 572, r: 48, label: '화분 무늬 띠 색상' },
        { x: 668, y: 405, r: 46, label: '부채선인장 오른쪽 잎' },
        { x: 828, y: 390, r: 54, label: '기둥 선인장 색상' },
        { x: 315, y: 262, r: 42, label: '마크라메 화분 술 장식' },
        { x: 512, y: 692, r: 56, label: '러그 다이아몬드 문양 색' },
        { x: 182, y: 668, r: 48, label: '모래 위의 사막 도마뱀' },
        { x: 785, y: 172, r: 48, label: '하늘을 나는 새의 수' },
      ],
    },
    {
      id: 'butterfly-pavilion',
      title: '나비의 화원',
      desc: '수국과 튤립 사이를 춤추는 나비 정원에서 달라진 부분을 찾아보세요.',
      render: renderButterflyPavilion,
      differences: [
        { x: 512, y: 478, r: 56, label: '정원 벤치 색상' },
        { x: 155, y: 195, r: 54, label: '매달린 황금 새장' },
        { x: 155, y: 540, r: 54, label: '왼쪽 수국 꽃 색상' },
        { x: 795, y: 560, r: 44, label: '오른쪽 수국 꽃송이' },
        { x: 576, y: 635, r: 44, label: '네 번째 튤립 색상' },
        { x: 512, y: 160, r: 48, label: '중앙 상단 제왕나비' },
        { x: 315, y: 290, r: 48, label: '왼쪽 날아가는 나비 색' },
        { x: 755, y: 215, r: 48, label: '오른쪽 상단 분홍 나비' },
        { x: 645, y: 375, r: 44, label: '벤치 위 노란 나비 각도' },
        { x: 412, y: 500, r: 48, label: '벤치 위의 밀짚모자' },
      ],
    },
    {
      id: 'autumn-tea',
      title: '단풍 찻집 정원',
      desc: '붉은 단풍과 따뜻한 찻잔이 어우러진 가을 정원의 변화를 살펴보세요.',
      render: renderAutumnTea,
      differences: [
        { x: 220, y: 130, r: 50, label: '왼쪽 종이 등불 색상' },
        { x: 512, y: 112, r: 50, label: '가운데 매달린 등불' },
        { x: 455, y: 595, r: 58, label: '도자기 찻주전자 색상' },
        { x: 558, y: 515, r: 46, label: '주전자에서 피어오르는 김' },
        { x: 732, y: 646, r: 44, label: '오른쪽 두 번째 찻잔' },
        { x: 282, y: 636, r: 44, label: '접시 위의 화과자 색상' },
        { x: 130, y: 472, r: 52, label: '분재 화분 색상' },
        { x: 790, y: 326, r: 46, label: '단풍나무 잎 색상' },
        { x: 355, y: 330, r: 44, label: '떨어지는 단풍잎' },
        { x: 92, y: 195, r: 48, label: '왼쪽 상단 풍경 종' },
      ],
    },
    {
      id: 'biolum-dome',
      title: '야간 발광 온실',
      desc: '별빛이 내려앉은 밤의 유리 돔에서 은은하게 빛나는 차이를 찾아보세요.',
      render: renderBiolumDome,
      differences: [
        { x: 512, y: 340, r: 56, label: '중앙 달빛꽃 색상' },
        { x: 418, y: 415, r: 44, label: '왼쪽 달빛꽃 봉오리' },
        { x: 608, y: 412, r: 44, label: '오른쪽 달빛꽃 색상' },
        { x: 136, y: 535, r: 46, label: '왼쪽 보라색 수정 기둥' },
        { x: 825, y: 505, r: 54, label: '오른쪽 수정 기둥 색상' },
        { x: 318, y: 618, r: 46, label: '왼쪽 반딧불이 병 불빛' },
        { x: 710, y: 622, r: 46, label: '오른쪽 반딧불이 유리병' },
        { x: 275, y: 215, r: 48, label: '왼쪽 발광 나방' },
        { x: 765, y: 225, r: 48, label: '오른쪽 발광 나방 색상' },
        { x: 520, y: 125, r: 50, label: '밤하늘의 별똥별' },
      ],
    },
  ]

  function renderSceneToCanvas(canvas, scene, isAltered, activeCount) {
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 1024, 768)
    const has = (idx) => isAltered && idx < activeCount
    scene.render(ctx, has)
    // Subtle vignette for illustration polish
    const vig = ctx.createRadialGradient(512, 384, 340, 512, 384, 650)
    vig.addColorStop(0, 'rgba(0,0,0,0)')
    vig.addColorStop(1, 'rgba(4, 12, 10, 0.34)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, 1024, 768)
  }

  return { SCENES, renderSceneToCanvas }
})
