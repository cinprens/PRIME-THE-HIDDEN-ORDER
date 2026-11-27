import { zeta, fmt, complexText } from './math.ts'
import type { Complex } from './math.ts'
export function chart(el: HTMLCanvasElement, readout: HTMLElement) {
  let mode: 'zeta' | 'z' = 'zeta',
    t = 14,
    point: Complex | null = { re: 13, im: 0 },
    nodes: { x: number; y: number; t: number }[] = []
  const curve = Array.from({ length: 301 }, (_, i) => zeta({ re: 0.5, im: i / 10 })!)
  const width = () => el.clientWidth || 260
  function draw() {
    const w = width(),
      h = el.clientHeight || 170,
      d = Math.min(devicePixelRatio, 2)
    el.width = Math.round(w * d)
    el.height = Math.round(h * d)
    const g = el.getContext('2d')!
    g.setTransform(d, 0, 0, d, 0, 0)
    g.clearRect(0, 0, w, h)
    const padding = 13,
      span = mode === 'zeta' ? 2.65 : Math.max(2, Math.hypot(point?.re || 0, point?.im || 0) * 1.25)
    const factor = Math.min((w - padding * 2) / (span * 2), (h - padding * 2) / (span * 1.48))
    const xc = mode === 'zeta' ? w * 0.39 : w * 0.5,
      yc = h * 0.52
    const X = (x: number) => xc + x * factor,
      Y = (y: number) => yc - y * factor
    g.lineWidth = 1
    const step = mode === 'zeta' ? 0.5 : 10 ** Math.floor(Math.log10(span)) * 0.5
    for (let a = -Math.ceil(w / (factor * step)); a <= Math.ceil(w / (factor * step)); a++) {
      const xx = Math.round(X(a * step)) + 0.5,
        yy = Math.round(Y(a * step)) + 0.5
      g.strokeStyle = a === 0 ? '#696075' : '#35313f'
      g.beginPath()
      g.moveTo(xx, 5)
      g.lineTo(xx, h - 7)
      g.moveTo(5, yy)
      g.lineTo(w - 6, yy)
      g.stroke()
    }
    g.font = '10px Consolas, monospace'
    g.fillStyle = '#b4a9c1'
    g.fillText('Im', xc + 5, 12)
    g.fillText('Re', w - 20, yc - 5)
    g.fillStyle = '#95899f'
    g.fillText('0', xc - 10, yc + 12)
    for (const a of [-2, -1, 1, 2]) {
      const xx = X(a * step * 2)
      if (xx > 6 && xx < w - 25) g.fillText(fmt(a * step * 2), xx - 3, yc + 12)
    }
    const selected = mode === 'zeta' ? curve[Math.round(t * 10)] : point
    if (mode === 'zeta') {
      nodes = curve.map((v, i) => ({ x: X(v.re), y: Y(v.im), t: i / 10 }))
      const grad = g.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#8062b9')
      grad.addColorStop(0.5, '#d2a5ef')
      grad.addColorStop(1, '#81b1da')
      g.strokeStyle = grad
      g.lineWidth = 1.5
      g.shadowColor = '#ba80f066'
      g.shadowBlur = 4
      g.beginPath()
      nodes.forEach((p, i) => {
        if (i) g.lineTo(p.x, p.y)
        else g.moveTo(p.x, p.y)
      })
      g.stroke()
      g.shadowBlur = 0
      nodes
        .filter((_, i) => i % 30 === 0)
        .forEach((p) => {
          g.fillStyle = '#c6a0e6'
          g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
        })
    } else if (selected) {
      g.setLineDash([4, 4])
      g.strokeStyle = '#8ea7b8'
      g.beginPath()
      g.moveTo(xc, yc)
      g.lineTo(X(selected.re), Y(selected.im))
      g.stroke()
      g.setLineDash([])
    }
    if (selected) {
      const x = X(selected.re),
        y = Y(selected.im)
      g.beginPath()
      g.arc(x, y, 6, 0, Math.PI * 2)
      g.fillStyle = '#b287de44'
      g.fill()
      g.beginPath()
      g.arc(x, y, 2.5, 0, Math.PI * 2)
      g.fillStyle = mode === 'zeta' ? '#efd4ff' : '#78e2df'
      g.fill()
    }
    readout.replaceChildren()
    const a = document.createElement('span'),
      b = document.createElement('b')
    a.textContent = mode === 'zeta' ? 's = 0,5 + ' + fmt(t, 1) + 'i' : 'z = ' + complexText(point, 3)
    b.textContent =
      mode === 'zeta'
        ? '|ζ(s)| ≈ ' + fmt(Math.hypot(selected!.re, selected!.im), 4)
        : point
          ? '|z| ≈ ' + fmt(Math.hypot(point.re, point.im), 4)
          : 'Tanımsız'
    readout.append(a, b)
  }
  const ro = new ResizeObserver(draw)
  ro.observe(el)
  const pick = (ev: PointerEvent) => {
    if (mode !== 'zeta') return
    const r = el.getBoundingClientRect(),
      x = ev.clientX - r.left,
      y = ev.clientY - r.top
    let dist = Infinity
    for (const p of nodes) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < dist) {
        dist = d
        t = p.t
      }
    }
    draw()
  }
  el.addEventListener('pointerdown', pick)
  el.addEventListener('pointermove', (e) => {
    if (e.buttons) pick(e)
  })
  el.addEventListener('keydown', (e) => {
    if (mode === 'zeta' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault()
      e.stopPropagation()
      t = Math.max(0, Math.min(30, Math.round((t + (e.key === 'ArrowRight' ? 0.1 : -0.1)) * 10) / 10))
      draw()
    }
  })
  return {
    setMode: (m: 'zeta' | 'z') => {
      mode = m
      draw()
    },
    setPoint: (v: Complex | null) => {
      point = v
      draw()
    },
  }
}
