import { canvas, poly } from './art.ts'
type P = [number, number]
function skyField(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const size = 128,
    noise = new Float32Array(size * size)
  let v = (seed + 1) * 2654435761
  for (let i = 0; i < noise.length; i++) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0
    noise[i] = v / 4294967296
  }
  const at = (x: number, y: number) => noise[((y & 127) << 7) + (x & 127)]
  const smooth = (x: number) => x * x * (3 - 2 * x)
  function sample(x: number, y: number) {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = smooth(x - a),
      v = smooth(y - b)
    return (
      (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) +
      (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v
    )
  }
  function fractal(x: number, y: number) {
    return (
      sample(x, y) * 0.52 +
      sample(x * 2.1 + 29, y * 2.1 - 13) * 0.26 +
      sample(x * 4.2 + 41, y * 4.2 + 7) * 0.14 +
      sample(x * 8.4, y * 8.4) * 0.08
    )
  }
  const frame = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const q = y / h,
        z = fractal(x / 79, y / 52),
        a = fractal(x / 44 + z * 2, y / 27 + z * 1.6),
        v = Math.max(0, Math.min(1, (a - 0.38 + q * 0.08) * 3.1))
      const cloud = v * v * (0.24 + q * 0.63),
        t = Math.max(0, q - 0.26),
        i = (y * w + x) * 4
      frame.data[i] = 12 + 25 * q + cloud * (75 + 71 * t)
      frame.data[i + 1] = 17 + 30 * q + cloud * (63 + 36 * t)
      frame.data[i + 2] = 41 + 38 * q + cloud * (101 + 32 * t)
      frame.data[i + 3] = 255
    }
  ctx.putImageData(frame, 0, 0)
}
export function terrain(region: number) {
  const W = 600,
    H = 400,
    image = canvas(W, H),
    g = image.getContext('2d')!
  let seed = (region + 1) * 23623
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h))
  }
  const shape = (p: P[], c: string) =>
    poly(
      g,
      p.map(([x, y]) => [Math.round(x), Math.round(y)]),
      c,
    )
  const pts = (x: number, y: number, w: number, h: number): P[] => [
    [x, y - h],
    [x + w, y],
    [x, y + h],
    [x - w, y],
  ]
  const hue = region % 3
  skyField(g, W, H, region + 10)
  for (let i = 0; i < 185; i++) {
    const x = rnd() * W,
      y = rnd() * H * 0.6
    rect(x, y, rnd() < 0.05 ? 2 : 1, 1, ['#8492b7', '#8991ae', '#b5bdd3', '#a9adc6'][i % 4])
  }
  function pine(x: number, y: number, s: number) {
    rect(x - s * 0.06, y - s * 0.66, s * 0.12, s * 0.69, '#363c3f')
    for (let i = 0; i < 4; i++) {
      const a = (0.19 + i * 0.135) * s,
        yy = y - s * (0.83 - i * 0.2)
      shape(
        [
          [x, yy - s * 0.25],
          [x + a * 0.44, yy + s * 0.09],
          [x + a * 0.29, yy + s * 0.1],
          [x + a * 0.57, yy + s * 0.24],
          [x, yy + s * 0.19],
          [x - a * 0.52, yy + s * 0.24],
          [x - a * 0.38, yy + s * 0.13],
          [x - a * 0.51, yy + s * 0.14],
        ],
        ['#244146', '#253f46', '#27504c', '#274f4e'][i],
      )
      shape(
        [
          [x, yy - s * 0.24],
          [x - a * 0.47, yy + s * 0.13],
          [x - a * 0.21, yy + s * 0.12],
          [x - a * 0.32, yy + s * 0.2],
          [x, yy + s * 0.14],
        ],
        ['#3c6261', '#3a6b63', '#437667', '#447768'][i],
      )
    }
  }
  function rock(x: number, y: number, rx: number, ry: number, deep: number, rich = false) {
    const rim: P[] = [],
      palette = ['#444454', '#343c4d', '#4c4e5c', '#535665', '#62616c', '#3a4452', '#565665']
    for (let edge = 0; edge < 4; edge++) {
      const p = pts(x, y, rx, ry),
        a = p[edge],
        b = p[(edge + 1) % 4],
        steps = rich ? 20 : 6
      for (let i = 0; i < steps; i++) {
        const t = i / steps
        rim.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * ry * 0.1])
      }
    }
    const front = rim.slice(rim.length * 0.25, rim.length * 0.75 + 1)
    for (let i = 0; i < front.length - 1; i++) {
      const a = front[i],
        b = front[i + 1],
        h = deep * (0.35 + rnd() * 0.54 + 0.15 * Math.cos(((a[0] - x) / rx) * Math.PI)),
        h2 = h * (0.7 + rnd() * 0.35),
        shade = palette[Math.floor(rnd() * palette.length)]
      shape(
        [a, b, [b[0] - 2, b[1] + h2 * 0.8], [(a[0] + b[0]) / 2, a[1] + h], [a[0] + 1, a[1] + h * 0.75]],
        shade,
      )
      for (let k = 0; k < (rich ? 6 : 2); k++)
        rect(
          a[0] + (b[0] - a[0]) * rnd(),
          a[1] + h * 0.7 * rnd(),
          rx * (0.008 + rnd() * 0.012),
          deep * (0.02 + rnd() * 0.13),
          ['#727277', '#343745', '#58666b', '#3c4a46'][k % 4],
        )
      rect(a[0], a[1] + 1, Math.abs(a[0] - b[0]) * 0.6 + 1, 2 + rnd() * 3, '#6e805d')
    }
    shape(rim, rich ? '#6d7568' : '#606e69')
    for (let i = 0; i < (rich ? 1100 : 50); i++) {
      const xx = (rnd() - 0.5) * 2,
        yy = (rnd() - 0.5) * 2
      if (Math.abs(xx) + Math.abs(yy) > 1) continue
      rect(
        x + xx * rx,
        y + yy * ry,
        1 + rnd() * 4,
        1 + rnd() * 2,
        ['#a1a18c', '#7c8c6f', '#4a6356', '#919984', '#6e7774'][Math.floor(rnd() * 5)],
      )
    }
  }
  for (const [x, y, s] of [
    [57, 111, 23],
    [115, 77, 17],
    [520, 112, 34],
    [562, 172, 14],
    [52, 241, 13],
    [437, 57, 14],
  ]) {
    const shift = (rnd() - 0.5) * 10
    rock(x + shift, y, s, s * 0.36, s * 1.2)
    pine(x + shift + 3, y - 2, s * 0.9)
  }
  const cx = 312,
    cy = 218,
    rx = 217,
    ry = 90
  rock(cx, cy, rx, ry, 91, true)
  const column = (x: number, y: number, h: number) => {
    const block = (xx: number, yy: number, w: number, depth: number, col: string) => {
      shape(
        [
          [xx - w, yy],
          [xx, yy + w * 0.44],
          [xx, yy + w * 0.44 + depth],
          [xx - w, yy + depth],
        ],
        '#697275',
      )
      shape(
        [
          [xx, yy + w * 0.44],
          [xx + w, yy],
          [xx + w, yy + depth],
          [xx, yy + w * 0.44 + depth],
        ],
        '#445361',
      )
      shape(pts(xx, yy, w, w * 0.44), col)
    }
    block(x, y, 9, 4, '#adb1a0')
    for (let off = 4; off < h; off += 6) block(x, y - off, 5.5, 6, '#9ca69d')
    block(x, y - h, 8, 3, '#adb3a3')
    block(x, y - h - 3, 8, 2, '#73856b')
  }
  const falls = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i < w; i++) {
      const off = rnd() * 7,
        height = h * (0.76 + rnd() * 0.25)
      rect(x + i, y + off, 1, height, ['#4e83ac', '#78accb', '#a0d0d7', '#67a0bd', '#527fa8'][i % 5])
      rect(x + i, y + off + rnd() * height, 1, 5, '#b5d8e3')
    }
  }
  function bloom(x: number, y: number, s: number) {
    const branches = [
      [-0.42, -0.65],
      [-0.18, -0.94],
      [0.15, -0.79],
      [0.43, -0.57],
      [0.04, -0.52],
    ]
    g.strokeStyle = '#4b3947'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x - 1, y - s * 0.38)
    g.stroke()
    for (const [u, v] of branches) {
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y - s * 0.2)
      g.lineTo(x + u * s, y + v * s)
      g.stroke()
    }
    for (const [u, v] of branches) {
      const xx = x + u * s,
        yy = y + v * s
      for (let i = 0; i < 55; i++) {
        const a = rnd() * Math.PI * 2,
          r = Math.sqrt(rnd()) * s * 0.25,
          dx = Math.cos(a) * r,
          dy = Math.sin(a) * r * 0.73,
          l = Math.floor(rnd() * 2) + (dy < 0 ? 2 : 0)
        rect(xx + dx, yy + dy, 1 + rnd() * 3, 2, ['#74456a', '#95587c', '#c27a9d', '#e39bbb'][l])
      }
    }
  }
  function arch(x: number, y: number, s: number) {
    const center = x,
      cy = y - s * 0.66
    for (let k = 0; k < 7; k++) {
      const yy = y - k * s * 0.1
      for (const side of [-1, 1]) {
        const xx = center + side * s * 0.4,
          ww = s * 0.16
        rect(xx - ww / 2, yy - 4, ww, 4, '#606475')
        rect(xx - ww / 2, yy - 4, ww * 0.54, 4, '#9a9991')
        rect(xx - ww / 2, yy - 4, ww, 1, '#b1a99c')
      }
    }
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i * Math.PI) / 11 + 0.008,
        b = Math.PI + ((i + 1) * Math.PI) / 11 - 0.008,
        ra = s * 0.47,
        ri = s * 0.32
      shape(
        [
          [center + Math.cos(a) * ra, cy + Math.sin(a) * ra],
          [center + Math.cos(b) * ra, cy + Math.sin(b) * ra],
          [center + Math.cos(b) * ri, cy + Math.sin(b) * ri],
          [center + Math.cos(a) * ri, cy + Math.sin(a) * ri],
        ],
        ['#95978a', '#b3ab96', '#838a85', '#a5a38f'][i % 4],
      )
    }
    for (let k = 0; k < 15; k++) {
      const xx = x - s * 0.3 + rnd() * s * 0.4,
        yy = cy - s * 0.38 + rnd() * 3
      rect(xx, yy, 2 + rnd() * 2, 2, k % 2 ? '#627d55' : '#8a9a67')
    }
  }
  arch(cx - 112, cy - ry + 47, 34)
  arch(cx - 62, cy - ry + 26, 32)
  bloom(cx - rx + 14, cy + 6, 27)
  bloom(cx + rx - 27, cy - 20, 31)
  falls(201, cy + ry * 0.53, 13, 113)
  falls(407, cy + ry * 0.58, 7, 83)
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    pine(cx - rx + rx * t - 4, cy - ry * t - 2, 16 + rnd() * 15)
    if (i % 2 === 0) column(cx - rx + rx * t - 1, cy - ry * t - 2, 17 + rnd() * 19)
  }
  for (let i = 0; i < 4; i++) pine(cx + rx * 0.5 + i * 21, cy - ry * 0.55 + i * 8, 16 + rnd() * 16)
  const portalX = cx + 32,
    portalY = cy - ry + 9
  for (let i = 3; i >= 0; i--)
    shape(pts(portalX, portalY + i * 3, 25 + i * 4, 7 + i * 1.5), i % 2 ? '#6a7381' : '#959ba0')
  const pg = g.createRadialGradient(portalX, portalY - 24, 2, portalX, portalY - 24, 36)
  pg.addColorStop(0, '#ba98fb')
  pg.addColorStop(0.35, '#8565c5')
  pg.addColorStop(0.63, '#575089')
  pg.addColorStop(1, '#67639c00')
  g.fillStyle = pg
  g.fillRect(portalX - 38, portalY - 62, 76, 76)
  const arc = (x: number, y: number, outer: number, inner: number, a: number, b: number, col: string) =>
    shape(
      [
        [x + Math.cos(a) * outer, y + Math.sin(a) * outer],
        [x + Math.cos(b) * outer, y + Math.sin(b) * outer],
        [x + Math.cos(b) * inner, y + Math.sin(b) * inner],
        [x + Math.cos(a) * inner, y + Math.sin(a) * inner],
      ],
      col,
    )
  for (let i = 0; i < 16; i++)
    arc(
      portalX,
      portalY - 21,
      25,
      18,
      (i * Math.PI) / 8,
      ((i + 1) * Math.PI) / 8 - 0.026,
      ['#8a8b90', '#a7a097', '#797c83', '#93908b'][i % 4],
    )
  for (let i = 0; i < 34; i++)
    rect(portalX + (rnd() - 0.5) * 25, portalY - 32 + rnd() * 22, 1, 1, '#dbc7ff')
  rect(portalX, portalY - 35, 1, 25, '#ead4ff')
  rect(portalX - 10, portalY - 22, 20, 1, '#c3a9f3')
  for (const [x, y] of [
    [cx - rx + 20, cy + 12],
    [cx + rx - 15, cy - 7],
    [cx + 77, cy - ry + 25],
  ]) {
    column(x, y, 18)
    rect(x - 3, y - 25, 6, 7, '#e38f43')
    rect(x - 1, y - 30, 3, 10, '#ffc96a')
    rect(x, y - 24, 1, 5, '#fff2bb')
  }
  if (hue)
    for (let i = 0; i < 12; i++) {
      const xx = cx - rx + 16 + rnd() * 21,
        yy = cy + 7 + rnd() * 9
      rect(xx, yy, 2, 2, '#c38ca9')
    }
  return image
}
