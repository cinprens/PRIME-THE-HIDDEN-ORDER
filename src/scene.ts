import { terrain } from './terrain.ts'
import PIXI from '../vendor/pixi.mjs'
import { canvas, crystal, poly } from './art.ts'
import { prime } from './math.ts'
import type { Game } from './store.ts'
const art = import.meta.glob(['../public/art/world.webp', '../public/art/explorer.png'], {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>
const image = async (src: string) => {
  const im = new Image()
  im.src = src
  await im.decode()
  return im
}
const W = 1200,
  H = 800
export type SceneMetrics = { renderer: string; frames: number; deltas: number[] }
export async function makeScene(host: HTMLElement, game: Game, onPick: (i: number) => void) {
  const bgSrc = art['../public/art/world.webp']

  const [painting, hero] = await Promise.all([
    bgSrc ? image(bgSrc) : Promise.resolve(null),
    image(art['../public/art/explorer.png']),
  ])
  const regularSurface = { cx: 0.52, top: 0.34, rx: 0.34, ry: 0.205 }
  const paintedSurface = { cx: 0.502, top: 0.312, rx: 0.345, ry: 0.187 }
  const regionSurface = () => (game.region === 0 && painting ? paintedSurface : regularSurface)
  let surface = regionSurface()
  function tilePoint(index: number) {
    const a = (index % 6) + 0.5,
      b = Math.floor(index / 6) + 0.5
    return {
      x: W * (surface.cx + ((a - b) * surface.rx) / 6),
      y: H * (surface.top + ((a + b) * surface.ry) / 6),
    }
  }
  let lastRegion = -1,
    scenery: HTMLCanvasElement | HTMLImageElement
  const gems = [crystal(), crystal(true)],
    board = canvas(W, H),
    g = board.getContext('2d')!
  const mote = canvas(16, 16),
    mg = mote.getContext('2d')!,
    halo = mg.createRadialGradient(8, 8, 0, 8, 8, 8)
  halo.addColorStop(0, '#fff4c9')
  halo.addColorStop(0.21, '#f5d797bb')
  halo.addColorStop(1, '#f4df9300')
  mg.fillStyle = halo
  mg.fillRect(0, 0, 16, 16)
  const heroCanvas = canvas(hero.naturalWidth, hero.naturalHeight)
  heroCanvas.getContext('2d')!.drawImage(hero, 0, 0)
  let zoom = 1,
    scale = 1,
    ox = 0,
    oy = 0,
    vw = 0,
    vh = 0,
    hover = -1,
    frame = 0,
    last = 0,
    phase = 0,
    dirty = true
  let pos = tilePoint(game.player),
    drawPos = { ...pos },
    walk = 0
  const metrics: SceneMetrics = { renderer: 'PixiJS · WebGL', frames: 0, deltas: [] }
  let nextFrame = 0
  let activeCrystals: { x: number; y: number }[] = []
  let renderer: any,
    root: any,
    boardTex: any,
    ground: any,
    actor: any,
    lights: any[] = [],
    actorTexture: any,
    moteTexture: any
  let screen: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D | null = null
  try {
    PIXI.utils.skipHello()
    renderer = new PIXI.Renderer({
      width: 2,
      height: 2,
      antialias: false,
      backgroundColor: 0x111322,
      resolution: Math.min(1.5, devicePixelRatio),
      autoDensity: true,
      powerPreference: 'low-power',
    })
    screen = renderer.view as HTMLCanvasElement
    root = new PIXI.Container()
    boardTex = PIXI.Texture.from(board)
    ground = new PIXI.Sprite(boardTex)
    root.addChild(ground)
    actorTexture = PIXI.Texture.from(heroCanvas)
    actorTexture.baseTexture.scaleMode = PIXI.SCALE_MODES.NEAREST
    actor = new PIXI.Sprite(actorTexture)
    actor.anchor.set(0.5, 0.97)
    root.addChild(actor)
    moteTexture = PIXI.Texture.from(mote)
    for (let i = 0; i < 24; i++) {
      const l = new PIXI.Sprite(moteTexture)
      l.anchor.set(0.5)
      root.addChild(l)
      lights.push(l)
    }
  } catch {
    metrics.renderer = 'Canvas 2D'
    screen = document.createElement('canvas')
    ctx = screen.getContext('2d', { alpha: false })
    if (!ctx) throw Error('Grafik yüzeyi açılamadı.')
  }
  Object.defineProperty(host, 'sceneMetrics', {
    configurable: true,
    get: () => ({ renderer: metrics.renderer, frames: metrics.frames, deltas: metrics.deltas.slice() }),
  })
  host.replaceChildren(screen)
  screen.setAttribute(
    'aria-label',
    'İzometrik ada. Bir hücre seçmek için tıkla veya yön tuşlarını kullan.',
  )
  screen.tabIndex = 0
  let rx = (W * surface.rx) / 6,
    ry = (H * surface.ry) / 6
  function tileOf(id: string) {
    if (/^n\d+$/.test(id)) {
      const n = Number(id.slice(1)) - 1
      return Math.floor(n / 36) === game.region ? n % 36 : -1
    }
    const obj = game.objects.find((o) => o.id === id && o.region === game.region)
    return obj?.tile ?? -1
  }
  function redraw() {
    if (lastRegion !== game.region) {
      surface = regionSurface()
      rx = (W * surface.rx) / 6
      ry = (H * surface.ry) / 6
      scenery = game.region === 0 && painting ? painting : terrain(game.region)
      lastRegion = game.region
    }
    g.clearRect(0, 0, W, H)
    g.imageSmoothingEnabled = false
    g.drawImage(scenery, 0, 0, W, H)
    if (game.region % 3 !== 0) {
      g.fillStyle = game.region % 3 === 1 ? '#64559c19' : '#1b778218'
      g.fillRect(0, 0, W, H)
    }
    const selected = tileOf(game.selected)
    activeCrystals = Array.from({ length: 36 }, (_, i) => i)
      .filter((i) => prime(game.region * 36 + i + 1))
      .map(tilePoint)
    for (let i = 0; i < 36; i++) {
      const { x, y } = tilePoint(i),
        n = game.region * 36 + i + 1,
        sel = i === selected,
        over = i === hover,
        variation = (n * 137 + 31) % 17
      const pts: [[number, number], [number, number], [number, number], [number, number]] = [
        [x, y - ry + 0.9],
        [x + rx - 1.8, y],
        [x, y + ry - 1],
        [x - rx + 1.8, y],
      ]
      poly(
        g,
        pts,
        sel
          ? 'rgba(88,122,127,.82)'
          : over
            ? 'rgba(110,104,133,.72)'
            : 'rgba(' + (64 + variation) + ',' + (64 + variation) + ',' + (78 + variation) + ',.55)',
      )
      g.lineWidth = sel ? 2.5 : 1.5
      g.strokeStyle = sel ? '#b2efe3' : over ? '#d6bbf7' : '#a6adb262'
      g.stroke()
      if ((n * 17) % 7 < 3) {
        const edge = ((n * 11) % 5) / 10
        g.save()
        g.clip()
        g.strokeStyle = '#20283a70'
        g.lineWidth = 1.4
        g.beginPath()
        g.moveTo(x - rx * 0.65, y - ry * 0.35)
        g.lineTo(x - rx * (0.4 - edge * 0.3), y - ry * 0.05)
        g.lineTo(x - rx * 0.44, y + ry * 0.15)
        g.lineTo(x - rx * 0.26, y + ry * 0.22)
        g.stroke()
        g.restore()
      }
      g.beginPath()
      g.moveTo(x - rx + 4, y + 1)
      g.lineTo(x, y + ry - 2)
      g.lineTo(x + rx - 4, y + 1)
      g.strokeStyle = sel ? '#73d0cb' : '#1e2439bb'
      g.lineWidth = 2
      g.stroke()
      if (sel) {
        g.save()
        g.shadowColor = '#5ae8cf'
        g.shadowBlur = 9
        g.strokeStyle = '#8ff6de'
        g.lineWidth = 1
        g.stroke()
        g.restore()
      }
    }
    for (const rel of game.relations) {
      const ids = rel.op === 'eq' ? [rel.a, rel.b] : [rel.a, rel.b, rel.c],
        ts = ids.map(tileOf)
      if (ts.some((v) => v < 0)) continue
      g.beginPath()
      ts.forEach((t, i) => {
        const p = tilePoint(t)
        if (i) g.lineTo(p.x, p.y)
        else g.moveTo(p.x, p.y)
      })
      g.strokeStyle = '#d7a3ffee'
      g.lineWidth = 2
      g.setLineDash([5, 4])
      g.stroke()
      g.setLineDash([])
    }
    const sorted = Array.from({ length: 36 }, (_, i) => i).sort(
      (a, b) => tilePoint(a).y - tilePoint(b).y,
    )
    for (const i of sorted) {
      const n = game.region * 36 + i + 1,
        { x, y } = tilePoint(i),
        obj = game.objects.some((o) => o.region === game.region && o.tile === i),
        isGem = prime(n) || obj
      if (isGem) {
        const s = rx * 1.04
        g.save()
        g.shadowColor = obj ? '#b174fc' : '#54f2e6'
        g.shadowBlur = 8
        g.imageSmoothingEnabled = false
        g.drawImage(gems[obj ? 1 : 0], x - s * 0.5, y - s * 0.94, s, (s * 52) / 48)
        g.restore()
      }
      if (game.labels) {
        const fs = Math.max(13, Math.min(20, rx * 0.34))
        g.save()
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'bold ' + fs + 'px Georgia'
        g.lineWidth = 3.3
        g.strokeStyle = '#202536'
        const yy = y + (isGem ? ry * 0.55 : 1)
        g.strokeText(String(n), x, yy)
        g.fillStyle = i === selected ? '#f0ffe5' : isGem ? '#c6faf0' : '#e5dfcf'
        g.fillText(String(n), x, yy)
        g.restore()
      }
    }
    boardTex?.baseTexture.update()
    dirty = false
  }
  function size() {
    vw = host.clientWidth
    vh = host.clientHeight
    if (!vw || !vh) return
    scale = Math.min(Math.max(vw / W, vh / H), Math.min(vw / (W * 0.77), vh / (H * 0.7))) * zoom
    ox = (vw - W * scale) / 2
    const verticalRoom = vh - H * scale
    oy = verticalRoom < 0 && zoom <= 1 ? verticalRoom * 0.08 : verticalRoom / 2
    if (renderer) {
      renderer.resize(vw, vh)
      root.scale.set(scale)
      root.position.set(ox, oy)
    } else {
      const d = Math.min(1.5, devicePixelRatio)
      screen.width = Math.ceil(vw * d)
      screen.height = Math.ceil(vh * d)
    }
    dirty = true
  }
  const observer = new ResizeObserver(size)
  observer.observe(host)
  size()
  function render(now: number) {
    frame = requestAnimationFrame(render)
    if (document.hidden || now + 0.5 < nextFrame) return
    nextFrame = now > nextFrame + 34 ? now + 1000 / 60 : nextFrame + 1000 / 60
    if (
      !game.motion &&
      !dirty &&
      drawPos.x === tilePoint(game.player).x &&
      drawPos.y === tilePoint(game.player).y
    )
      return
    const dt = last ? Math.min(now - last, 120) : 16
    if (last && now - last > 0 && now - last < 1000) {
      metrics.deltas.push(now - last)
      if (metrics.deltas.length > 240) metrics.deltas.shift()
    }
    last = now
    metrics.frames++
    if (game.motion) phase += dt / 1000
    pos = tilePoint(game.player)
    const dx = pos.x - drawPos.x,
      dy = pos.y - drawPos.y,
      dist = Math.hypot(dx, dy)
    const move = game.motion && dist > 1 ? Math.min(1, dt * 0.007) : 1
    drawPos = { x: drawPos.x + dx * move, y: drawPos.y + dy * move }
    if (dist > 1) walk += dt / 60
    if (dirty) redraw()
    const w = rx * 0.62,
      h = (w * hero.height) / hero.width,
      hx = drawPos.x,
      hy = drawPos.y + 2 - (game.motion && dist > 1 ? Math.abs(Math.sin(walk)) * 3 : 0)
    if (renderer) {
      actor.position.set(hx, hy)
      actor.width = w
      actor.height = h
    } else if (ctx) {
      const d = screen.width / vw
      ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.fillStyle = '#151526'
      ctx.fillRect(0, 0, vw, vh)
      ctx.translate(ox, oy)
      ctx.scale(scale, scale)
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(board, 0, 0)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(hero, hx - w / 2, hy - h * 0.97, w, h)
    }
    for (let i = 0; i < 24; i++) {
      const t = phase * 0.65 + i * 2.864
      const crystal = activeCrystals[i]
      const lift = (phase * 10 + i * 5) % 22
      let fx = crystal ? crystal.x + Math.sin(t) * 3 : ((i * 197 + 127) % W) + Math.sin(t * 0.8) * 7
      let fy = crystal ? crystal.y - rx * 0.77 - lift : ((i * 133 + 42) % (H * 0.75)) + Math.cos(t) * 9
      let alpha = crystal ? Math.sin((Math.PI * lift) / 22) * 0.85 : 0.42 + 0.38 * Math.sin(t + i * 0.8)
      const s = crystal ? 4.5 : i % 4 === 0 ? 6 : 3
      let width = s,
        height = s,
        tint = 0xffffff
      if (painting && game.region === 0 && i >= 18) {
        if (i < 21) {
          const fall = (phase * 0.65 + i * 0.29) % 1
          fx = W * (0.163 + (i - 18) * 0.012)
          fy = H * (0.654 + fall * 0.271)
          width = 2.6
          height = 15
          tint = 0x9effff
          alpha = 0.5 * Math.sin(Math.PI * fall)
        } else if (i < 23) {
          fx = W * (i === 21 ? 0.522 : 0.711)
          fy = H * (i === 21 ? 0.232 : 0.26)
          width = 26 + 2 * Math.sin(phase * 9)
          height = width * 1.15
          tint = 0xffbd66
          alpha = 0.27 + 0.12 * Math.sin(phase * 8 + i)
        } else {
          fx = W * 0.631
          fy = H * 0.203
          width = 60
          height = 84
          tint = 0x61ffee
          alpha = 0.11 + 0.065 * Math.sin(phase * 2)
        }
      }
      if (renderer) {
        lights[i].position.set(fx, fy)
        lights[i].width = width
        lights[i].height = height
        lights[i].tint = tint
        lights[i].alpha = alpha
      } else if (ctx) {
        ctx.globalAlpha = alpha
        ctx.drawImage(mote, fx - width / 2, fy - height / 2, width, height)
      }
    }
    if (ctx) ctx.globalAlpha = 1
    if (renderer) renderer.render(root)
  }
  frame = requestAnimationFrame(render)
  function hit(e: PointerEvent | MouseEvent) {
    const r = screen.getBoundingClientRect(),
      x = (((e.clientX - r.left) / r.width) * vw - ox) / scale,
      y = (((e.clientY - r.top) / r.height) * vh - oy) / scale
    const u = (x - W * surface.cx) / rx,
      v = (y - H * surface.top) / ry,
      a = Math.floor((u + v) / 2),
      b = Math.floor((v - u) / 2)
    return a >= 0 && a < 6 && b >= 0 && b < 6 ? b * 6 + a : -1
  }
  screen.addEventListener('pointermove', (e) => {
    const h = hit(e)
    if (h !== hover) {
      hover = h
      dirty = true
      screen.style.cursor = h >= 0 ? 'pointer' : 'default'
    }
  })
  screen.addEventListener('pointerleave', () => {
    hover = -1
    dirty = true
  })
  screen.addEventListener('click', (e) => {
    const h = hit(e)
    if (h >= 0) onPick(h)
  })
  return {
    metrics,
    refresh: () => {
      dirty = true
    },
    setZoom: (n: number) => {
      zoom = n
      size()
    },
    dispose: () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      if (renderer) {
        root.destroy({ children: true })
        boardTex.destroy(true)
        actorTexture.destroy(true)
        moteTexture.destroy(true)
        renderer.destroy()
      }
    },
  }
}
