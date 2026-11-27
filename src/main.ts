import './style.css'
import { icon, mark } from './icons.ts'
import { prime, worldAtom, complexText, fmt, valueOf, validInput, zetaDomain } from './math.ts'
import type { Atom, Relation, Operation } from './math.ts'
import { verify, checkObject } from './verify.ts'
import { load, save, initial, encoded, statusText } from './store.ts'
import type { Game, Entry } from './store.ts'
import { crystal, toolArt } from './art.ts'
import { makeScene } from './scene.ts'
import { chart } from './chart.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
const btn = (id: string, title: string, glyph: string, cls = 'icon-btn') =>
  '<button id="' +
  id +
  '" class="' +
  cls +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(glyph, 17) +
  '</button>'
const actions = [
  ['move', 'Seç'],
  ['eye', 'Gözlemle'],
  ['cube', 'Nesne oluştur'],
  ['link', 'Bağ kur'],
  ['verify', 'Doğrula'],
]
const sounds: Record<string, number> = { pick: 440, observation: 640, build: 520, check: 740 }
const thumbs = [crystal().toDataURL(), crystal(true).toDataURL()]
const events = new Map<string, () => void>()
let game: Game = initial(),
  canSave = true,
  scene: Awaited<ReturnType<typeof makeScene>> | undefined,
  tool = 0,
  zoom = 1,
  toastTimer = 0,
  saveSeq = 0,
  audio: AudioContext | undefined
let dialogReturn: HTMLElement | null = null,
  section = 'world'
const layout = `<header class="head"><div class="head-inner"><button class="brand" id="home" aria-label="PRIME dünyasına dön">${mark}<span><b>PRIME</b><small>THE HIDDEN ORDER</small></span></button>
<nav class="nav" aria-label="Ana menü"><button id="world-nav" class="active" title="Dünya">${icon('world')}Dünya</button><button id="work-nav" title="Atölye">${icon('flask')}Atölye</button><button id="log-nav" title="Günlük">${icon('book')}Günlük</button></nav>
<div class="head-actions"><span class="local"><i class="dot"></i>Yerel oturum</span>${btn('audio', 'Sesi aç', 'mute')}${btn('settings', 'Ayarlar', 'settings')}</div></div></header>
<main class="shell"><div class="titlebar"><div class="heading"><h1>Keşif Atlası</h1><i class="vline"></i><span class="scope">${icon('world', 15)} Serbest keşif</span></div><div class="stats"><span class="stat" title="Adadaki asal kristaller"><i class="mint">${icon('gem', 17)}</i><b id="prime-count">11</b><span>Kristal</span></span><span class="stat" title="Oluşturulan nesneler"><i class="violet">${icon('cube', 17)}</i><b id="obj-count">0</b><span>Nesne</span></span><span class="stat" title="Kaydedilen gözlemler"><i class="gold">${icon('book', 17)}</i><b id="obs-count">0</b><span>Gözlem</span></span></div></div>
<div class="columns"><div class="left"><section class="world" id="world" aria-label="Oyun dünyası"><div id="stage" class="stage"></div><div class="screen-shade"></div>
<div class="world-top"><button id="region" class="world-location">${icon('layers', 15)}<b id="region-text">Ada 01</b>${icon('chev', 13)}</button>${btn('full', 'Tam ekran', 'expand', 'icon-btn floating')}</div>
<div class="world-bottom"><div><div class="region-label" id="range">SAYI ALANI · 1–36</div><h2>Asal Adası</h2></div><div class="zoom">${btn('minus', 'Uzaklaştır', 'minus', '')}<span id="zoom">100%</span>${btn('plus', 'Yakınlaştır', 'plus', '')}</div></div>
<div class="mob-controls" aria-label="Hareket"><button data-dir="up" aria-label="Yukarı git">↑</button><button data-dir="left" aria-label="Sola git">←</button><button data-dir="right" aria-label="Sağa git">→</button><button data-dir="down" aria-label="Aşağı git">↓</button></div></section>
<section class="panel dock"><div class="section-title"><h2>${icon('layers', 17)}Araç kemeri</h2><small>KISAYOLLAR &nbsp; 1 — 5</small></div><div class="tools">${actions.map(([name, label], i) => `<button id="tool-${i}" class="tool ${i === 0 ? 'active' : ''}" aria-pressed="${i === 0}"><kbd>${i + 1}</kbd><img alt="" src="${toolArt(name)}"><span>${label}</span></button>`).join('')}</div></section></div>
<aside class="side"><section class="panel"><div class="paneltitle">${icon('scan', 17)}<h2>Nesne inceleyici</h2><button id="inspect-check" class="info" title="Seçili nesneyi doğrula" aria-label="Seçili nesneyi doğrula">${icon('check', 15)}</button></div><div class="inspect-body"><div class="selected"><div class="artifact-thumb" id="thumb"></div><div><div class="type-label" id="kind-label"></div><h3 id="obj-name"></h3><div id="obj-val" class="mathval"></div></div></div><dl class="attributes"><div class="panelrow"><dt>Koordinat</dt><dd id="coords"></dd></div><div class="panelrow"><dt>Sayı kümesi</dt><dd id="domain"></dd></div></dl><button id="observe" class="primary block">${icon('book', 15)}Gözlemi kaydet</button></div></section>
<section class="panel chart-card"><div class="paneltitle">${icon('chart', 17)}<h2>Karmaşık düzlem</h2></div><div class="chart-body"><div class="chart-toolbar"><span class="legend" id="chart-label">ζ(½ + it)</span><div class="tabs" aria-label="Grafik türü"><button id="plot-z" aria-pressed="false">z</button><button id="plot-zeta" class="active" aria-pressed="true">ζ(s)</button></div></div><canvas id="plot" class="plot" tabindex="0" aria-label="Karmaşık düzlemde 0 ile 30 arasındaki t değerleri için zeta örnekleri. Bir nokta seç veya sol ve sağ okları kullan."></canvas><div class="readout" id="readout"></div></div></section></aside></div>
<footer class="foot"><div class="keys">${icon('keyboard', 15)}<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>Hareket</span>${icon('cursor', 14)}<span>Hücre seç</span></div><div>${icon('store', 14)}<strong id="save-status" role="status">Yerel kayıt açılıyor</strong><span>·</span><span id="bytes"></span></div></footer></main>
<dialog id="dialog" aria-labelledby="dialog-title"><div class="modal-head"><h2 id="dialog-title"></h2>${btn('close', 'Kapat', 'close')}</div><div class="modal-body" id="modal-content"></div></dialog><div class="toast" role="status" id="toast"></div>`
$('app').innerHTML = layout
const dialog = $<HTMLDialogElement>('dialog')
const graph = chart($<HTMLCanvasElement>('plot'), $('readout'))
function notify(message: string) {
  $('toast').textContent = message
  $('toast').classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => $('toast').classList.remove('show'), 2250)
}
function chime(k: string) {
  if (!game.sound) return
  try {
    audio ??= new AudioContext()
    void audio.resume()
    const osc = audio.createOscillator(),
      gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = sounds[k] || 440
    gain.gain.setValueAtTime(0.045, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + 0.3)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
  } catch {
    /* sound is optional */
  }
}
function persist() {
  $('bytes').textContent = encoded(game).toLocaleString('tr-TR') + ' B'
  if (!canSave) return
  const seq = ++saveSeq
  $('save-status').textContent = 'Kaydediliyor…'
  void save(game)
    .then(() => {
      if (seq === saveSeq) $('save-status').textContent = 'Yerel kayıt güncel'
    })
    .catch((error: unknown) => {
      $('save-status').textContent = 'Kayıt başarısız · oturum bellekte'
      notify(
        error instanceof Error && error.message.startsWith('Başka sekme')
          ? error.message
          : 'Tarayıcı yerel kaydı yazamadı.',
      )
    })
}
function atom(id: string): Atom | undefined {
  if (/^n[1-9]\d*$/.test(id)) {
    const n = Number(id.slice(1))
    if (n <= 36000) return worldAtom(n)
  }
  return game.objects.find((o) => o.id === id)
}
const current = () => atom(game.selected) ?? worldAtom(game.region * 36 + 1)
const short = (a: Atom) => (a.id.startsWith('n') ? String(a.re) : a.name)
function relateText(r: Relation) {
  const val = (id: string) => {
    const a = atom(id)
    return a ? short(a) : '?'
  }
  return (
    val(r.a) +
    (r.op === 'eq' ? ' = ' + val(r.b) : (r.op === 'add' ? ' + ' : ' × ') + val(r.b) + ' = ' + val(r.c))
  )
}
function sync() {
  const x = current(),
    natural = x.kind === 'complex' && x.im === 0 && Number.isInteger(x.re) && x.re >= 0,
    p = x.id.startsWith('n') && prime(x.re),
    custom = !x.id.startsWith('n')
  $('prime-count').textContent = String(
    Array.from({ length: 36 }, (_, i) => prime(1 + i + game.region * 36)).filter(Boolean).length,
  )
  $('obj-count').textContent = String(game.objects.length)
  $('obs-count').textContent = String(game.journal.filter((x) => x.type === 'observation').length)
  $('region-text').textContent = 'Ada ' + String(game.region + 1).padStart(2, '0')
  $('range').textContent = 'SAYI ALANI · ' + (game.region * 36 + 1) + '–' + (game.region * 36 + 36)
  $('obj-name').textContent = x.name
  $('kind-label').textContent = custom
    ? x.kind === 'zeta'
      ? 'ZETA ÖRNEĞİ'
      : 'OYUNCU NESNESİ'
    : 'SEÇİLİ HÜCRE'
  $('obj-val').textContent =
    (x.kind === 'zeta' ? 'ζ(s) ≈ ' : custom ? 'z = ' : 'n = ') + complexText(valueOf(x), 4)
  $('coords').textContent = '(' + (x.tile % 6) + ', ' + Math.floor(x.tile / 6) + ')'
  $('domain').textContent = natural
    ? 'ℕ · Doğal sayılar'
    : x.kind === 'zeta'
      ? 'ℂ · Sayısal örnek'
      : x.im !== 0
        ? 'ℂ · Karmaşık sayılar'
        : Number.isInteger(x.re)
          ? 'ℤ · Tam sayılar'
          : 'ℚ · Rasyonel sayılar'
  $('thumb').innerHTML =
    p || custom ? '<img alt="" src="' + thumbs[custom ? 1 : 0] + '">' : '<span>' + x.re + '</span>'
  $('audio').innerHTML = icon(game.sound ? 'sound' : 'mute', 17)
  $('audio').setAttribute('aria-label', game.sound ? 'Sesi kapat' : 'Sesi aç')
  $('audio').title = game.sound ? 'Sesi kapat' : 'Sesi aç'
  graph.setPoint(valueOf(x))
  scene?.refresh()
}
function markNav(sec: string) {
  section = sec
  ;['world', 'work', 'log'].forEach((n) => $(n + '-nav').classList.toggle('active', sec === n))
}
function view(title: string, html: string, sec = 'world') {
  if (!dialog.open) dialogReturn = document.activeElement as HTMLElement
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  $('dialog-title').textContent = title
  $('modal-content').innerHTML = html
  markNav(sec)
  if (!dialog.open) dialog.showModal()
}
function setTool(i: number) {
  tool = i
  actions.forEach((_, k) => {
    const b = $('tool-' + k)
    b.classList.toggle('active', k === i)
    b.setAttribute('aria-pressed', String(k === i))
  })
}
function close() {
  dialog.close()
}
dialog.addEventListener('close', () => {
  markNav('world')
  setTool(0)
  dialogReturn?.focus()
  dialogReturn = null
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
})
function logEntry(type: Entry['type'], text: string, detail: string) {
  if (game.journal.length >= 1000) {
    notify('Günlük kapasitesi dolu (1.000 kayıt).')
    return false
  }
  game.journal.push({ id: uid(), time: Date.now(), type, text, detail })
  return true
}
function record() {
  const a = current()
  const detail =
    'Ada ' +
    (a.region + 1) +
    ' · (' +
    (a.tile % 6) +
    ', ' +
    Math.floor(a.tile / 6) +
    ') · ' +
    (a.kind === 'zeta' ? 's = ' + complexText(a) + ' · ζ(s) ≈ ' : 'z = ') +
    complexText(valueOf(a), 6)
  if (game.journal.some((e) => e.type === 'observation' && e.text === a.name && e.detail === detail)) {
    notify('Bu gözlem zaten günlükte.')
    return
  }
  if (logEntry('observation', a.name, detail)) {
    sync()
    persist()
    chime('observation')
    notify('Gözlem günlüğe kaydedildi.')
  }
}
function pick(i: number, act = true) {
  game.player = i
  game.selected =
    game.objects.filter((o) => o.region === game.region && o.tile === i).at(-1)?.id ??
    'n' + (game.region * 36 + i + 1)
  sync()
  persist()
  chime('pick')
  if (act && tool === 1) record()
}
function move(d: string) {
  const a = game.player % 6,
    b = Math.floor(game.player / 6)
  const x = a + (d === 'right' ? 1 : d === 'left' ? -1 : 0),
    y = b + (d === 'down' ? 1 : d === 'up' ? -1 : 0)
  if (x >= 0 && x < 6 && y >= 0 && y < 6) pick(y * 6 + x, false)
}
function openRegion() {
  view(
    'Ada geçitleri',
    `<div class="region-nav"><button class="secondary" id="prev" ${game.region === 0 ? 'disabled' : ''}>Önceki ada</button><b>Ada ${game.region + 1}</b><button class="secondary" id="next" ${game.region >= 999 ? 'disabled' : ''}>Sonraki ada</button></div><div class="divider"></div><p>Bu adanın sayı alanı <b>${game.region * 36 + 1}–${game.region * 36 + 36}</b>.</p>`,
  )
  const change = (d: number) => {
    game.region += d
    game.player = 26
    game.selected = 'n' + (game.region * 36 + game.player + 1)
    sync()
    persist()
    close()
    notify('Ada ' + (game.region + 1) + ' açıldı.')
  }
  $('prev').onclick = () => change(-1)
  $('next').onclick = () => change(1)
}
function openSettings() {
  view(
    'Ayarlar',
    `<label class="settings-line">Ortam animasyonları<input id="motion-toggle" type="checkbox" ${game.motion ? 'checked' : ''}></label><label class="settings-line">Etkileşim sesleri<input id="sound-toggle" type="checkbox" ${game.sound ? 'checked' : ''}></label><label class="settings-line">Hücre numaraları<input id="label-toggle" type="checkbox" ${game.labels ? 'checked' : ''}></label><div class="divider"></div><p class="note">Grafik motoru · ${scene?.metrics.renderer ?? 'Başlatılıyor'}<br>Yerel kayıt · IndexedDB · ${encoded(game)} bayt</p>`,
  )
  for (const [id, key] of [
    ['motion-toggle', 'motion'],
    ['sound-toggle', 'sound'],
    ['label-toggle', 'labels'],
  ] as const) {
    $<HTMLInputElement>(id).onchange = (e) => {
      game[key] = (e.target as HTMLInputElement).checked
      sync()
      persist()
      if (key === 'sound') chime('pick')
    }
  }
}
function journal() {
  view(
    'Keşif günlüğü',
    game.journal.length
      ? `<div class="list">${game.journal
          .slice()
          .reverse()
          .map(
            (e) =>
              `<div class="listitem"><div><small>${e.type === 'check' ? 'DENEY' : 'GÖZLEM'} · ${new Date(e.time).toLocaleString('tr-TR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small><b>${esc(e.text)}</b><small>${esc(e.detail)}</small></div>${icon(e.type === 'check' ? 'flask' : 'eye', 17)}</div>`,
          )
          .join('')}</div>`
      : '<p class="empty">Kaydettiğin gözlemler ve deney sonuçları burada görünecek.</p>',
    'log',
  )
}
function workshop() {
  view(
    'Atölye',
    `<div class="modal-tabs"><button class="primary" id="new-obj">${icon('cube', 15)}Nesne oluştur</button><button class="secondary" id="new-rel">${icon('link', 15)}Bağ kur</button></div><h3>Nesneler · ${game.objects.length}</h3>${game.objects.length ? '<div class="list">' + game.objects.map((o) => `<div class="listitem"><div><b>${esc(o.name)}</b><small>${o.kind === 'zeta' ? 'ζ(s) ≈ ' : 'z = '}${complexText(valueOf(o), 4)} · Ada ${o.region + 1}</small></div><button class="secondary" data-object="${esc(o.id)}">Seç</button></div>`).join('') + '</div>' : '<p class="empty">Henüz bir nesne oluşturmadın.</p>'}<div class="divider"></div><h3>İlişkiler · ${game.relations.length}</h3>${game.relations.length ? '<div class="list">' + game.relations.map((r) => `<div class="listitem"><b>${esc(relateText(r))}</b><button class="secondary" data-relation="${esc(r.id)}">Düzenle</button></div>`).join('') + '</div>' : '<p class="empty">Henüz bir ilişki kurmadın.</p>'}`,
    'work',
  )
  $('new-obj').onclick = () => objectForm()
  $('new-rel').onclick = () => relationForm()
  document.querySelectorAll<HTMLButtonElement>('[data-object]').forEach(
    (b) =>
      (b.onclick = () => {
        const a = atom(b.dataset.object!)!
        game.region = a.region
        game.player = a.tile
        game.selected = a.id
        sync()
        persist()
        close()
      }),
  )
  document
    .querySelectorAll<HTMLButtonElement>('[data-relation]')
    .forEach(
      (b) => (b.onclick = () => relationForm(game.relations.find((r) => r.id === b.dataset.relation))),
    )
}
function objectForm() {
  setTool(2)
  const cell = current().tile
  view(
    'Nesne oluştur',
    `<form class="form" id="obj-form"><label>Nesne türü<select name="kind" id="object-type"><option value="complex">Karmaşık sayı</option><option value="zeta">Riemann zeta örneği</option></select></label><label>Ad<input name="name" maxlength="28" required placeholder="Nesnenin adı" autocomplete="off"></label><div class="split"><label>Gerçel kısım<input name="re" type="number" min="-10000" max="10000" step="0.0001" required value="0"></label><label>Sanal kısım<input name="im" type="number" min="-10000" max="10000" step="0.0001" required value="0"></label></div><p class="dialogform-hint" id="input-hint">Ada ${game.region + 1} · Hücre ${game.region * 36 + cell + 1} · En fazla dört ondalık basamak.</p><div class="error" role="alert" id="form-error"></div><button class="primary" type="submit">${icon('cube', 16)}Adada oluştur</button></form>`,
    'work',
  )
  const form = $<HTMLFormElement>('obj-form')
  $('object-type').onchange = () => {
    const z = $<HTMLSelectElement>('object-type').value === 'zeta'
    $('input-hint').textContent = z
      ? 'Örnekleme alanı: −2 ≤ Re(s) ≤ 8 ve |Im(s)| ≤ 40.'
      : 'En fazla dört ondalık basamak.'
    for (const key of ['re', 'im']) {
      const el = form.elements.namedItem(key) as HTMLInputElement
      el.min = z ? (key === 're' ? '-2' : '-40') : '-10000'
      el.max = z ? (key === 're' ? '8' : '40') : '10000'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const data = new FormData(form),
      name = String(data.get('name')).trim(),
      re = Number(data.get('re')),
      im = Number(data.get('im')),
      kind = data.get('kind') as Atom['kind']
    if (
      !name ||
      !validInput(re) ||
      !validInput(im) ||
      (kind === 'zeta' && (!zetaDomain({ re, im }) || (re === 1 && im === 0)))
    ) {
      $('form-error').textContent =
        kind === 'zeta' && re === 1 && im === 0
          ? 's = 1 noktasında zeta fonksiyonunun kutbu vardır.'
          : 'Adı ve sayı aralığını kontrol et.'
      return
    }
    if (game.objects.length >= 256) {
      $('form-error').textContent = '256 nesnelik prototip kapasitesine ulaşıldı.'
      return
    }
    const a: Atom = { id: 'o' + uid(), kind, name, re, im, tile: cell, region: game.region }
    game.objects.push(a)
    game.selected = a.id
    game.player = cell
    sync()
    persist()
    close()
    chime('build')
    notify(name + ' adaya yerleştirildi.')
  }
}
function operands(extra: string[] = []) {
  const map = new Map<string, Atom>()
  ;[
    ...Array.from({ length: 36 }, (_, i) => worldAtom(game.region * 36 + i + 1)),
    ...game.objects,
    ...extra.map(atom).filter((a): a is Atom => !!a),
  ].forEach((a) => map.set(a.id, a))
  return [...map.values()]
}
function relationForm(existing?: Relation) {
  setTool(3)
  const list = operands(existing ? [existing.a, existing.b, existing.c] : []),
    opts = (val: string) =>
      list
        .map(
          (o) =>
            `<option value="${esc(o.id)}" ${o.id === val ? 'selected' : ''}>${esc(short(o))}${o.id.startsWith('n') ? '' : ' · ' + complexText(valueOf(o), 3)}</option>`,
        )
        .join('')
  view(
    existing ? 'İlişkiyi düzenle' : 'Bağ kur',
    `<form class="form" id="rel-form"><label>İşlem<select id="op"><option value="eq">Eşitlik · a = b</option><option value="add">Toplama · a + b = c</option><option value="mul">Çarpma · a × b = c</option></select></label><div class="split"><label>Birinci nesne · a<select id="operand-a">${opts(existing?.a ?? game.selected)}</select></label><label>İkinci nesne · b<select id="operand-b">${opts(existing?.b ?? '')}</select></label></div><label id="result-field">Sonuç nesnesi · c<select id="operand-c">${opts(existing?.c ?? '')}</select></label><p class="note">Kaydedilen ilişki, doğrulama için bir iddiadır.</p><button class="primary">${icon('link', 16)}İlişkiyi kaydet</button></form>`,
    'work',
  )
  const op = $<HTMLSelectElement>('op')
  op.value = existing?.op ?? 'eq'
  const toggle = () => ($('result-field').style.display = op.value === 'eq' ? 'none' : 'grid')
  op.onchange = toggle
  toggle()
  $<HTMLFormElement>('rel-form').onsubmit = (e) => {
    e.preventDefault()
    if (!existing && game.relations.length >= 256) {
      notify('İlişki kapasitesi dolu.')
      return
    }
    const r: Relation = {
      id: existing?.id ?? uid(),
      a: $<HTMLSelectElement>('operand-a').value,
      b: $<HTMLSelectElement>('operand-b').value,
      c: $<HTMLSelectElement>('operand-c').value,
      op: op.value as Operation,
    }
    if (existing) game.relations[game.relations.findIndex((x) => x.id === r.id)] = r
    else game.relations.push(r)
    scene?.refresh()
    persist()
    checks(r.id)
  }
}
function checks(id?: string, objectOnly = false) {
  setTool(4)
  if (objectOnly || !game.relations.length) {
    const x = current()
    view(
      'Doğrulama',
      `<div class="listitem"><div><small>SEÇİLİ NESNE</small><b>${esc(x.name)} · ${complexText(valueOf(x), 5)}</b></div>${icon('scan', 20)}</div><div class="modal-actions"><button class="secondary" id="first-relation">${icon('link', 15)}Bağ kur</button><button class="primary" id="run-object">${icon('check', 15)}Nesneyi doğrula</button></div><div id="verdict" role="status"></div>`,
      'work',
    )
    $('first-relation').onclick = () => relationForm()
    $('run-object').onclick = () => {
      const v = checkObject(x, valueOf(x)),
        title = v.status === 'exact-instance' ? 'Nesne doğrulandı' : statusText(v.status),
        detail = x.name + ' · ' + v.description
      $('verdict').innerHTML =
        '<div class="verdict"><b>' + title + '</b><p>' + esc(v.description) + '</p></div>'
      if (!game.journal.some((e) => e.text === title && e.detail === detail))
        logEntry('check', title, detail)
      persist()
      chime('check')
    }
    return
  }
  view(
    'Doğrulama',
    `<div class="form"><label>İlişki<select id="claim">${game.relations.map((r) => `<option value="${esc(r.id)}" ${r.id === id ? 'selected' : ''}>${esc(relateText(r))}</option>`).join('')}</select></label><div class="split"><button class="secondary" id="edit-claim">Düzenle</button><button class="primary" id="run">${icon('check', 16)}Doğrula</button></div></div><div id="verdict" role="status"></div>`,
    'work',
  )
  const r = () => game.relations.find((r) => r.id === $<HTMLSelectElement>('claim').value)!
  $('claim').onchange = () => $('verdict').replaceChildren()
  $('edit-claim').onclick = () => relationForm(r())
  $('run').onclick = () => {
    const v = verify({
        schema: 'prime.claim.v1',
        relation: r(),
        objects: operands([r().a, r().b, r().c]),
      }),
      txt = statusText(v.status)
    const info =
      v.residual !== undefined
        ? ' · Fark ' + v.residual.toExponential(2) + ' · Tolerans ' + v.tolerance!.toExponential(2)
        : ''
    $('verdict').innerHTML =
      `<div class="verdict"><b>${txt}</b><p>${esc(v.description + info)}</p><p>Genel ispat: sunulmadı.</p></div>`
    const details = relateText(r()) + ' · ' + v.description + info
    if (!game.journal.some((e) => e.type === 'check' && e.text === txt && e.detail === details))
      logEntry('check', txt, details)
    persist()
    chime('check')
  }
}
function runTool(i: number) {
  setTool(i)
  if (i === 0) {
    $('stage').querySelector('canvas')?.focus()
    return
  }
  if (i === 1) {
    record()
    return
  }
  if (i === 2) objectForm()
  if (i === 3) relationForm()
  if (i === 4) checks()
}
function plotMode(m: 'z' | 'zeta') {
  graph.setMode(m)
  $('chart-label').textContent = m === 'z' ? 'Seçili nesne' : 'ζ(½ + it)'
  for (const id of ['z', 'zeta']) {
    const b = $('plot-' + id)
    b.classList.toggle('active', m === id)
    b.setAttribute('aria-pressed', String(m === id))
  }
}
function volume() {
  game.sound = !game.sound
  sync()
  persist()
  chime('pick')
}
function zoomBy(by: number) {
  zoom = Math.min(1.6, Math.max(0.85, Math.round((zoom + by) * 100) / 100))
  $('zoom').textContent = Math.round(zoom * 100) + '%'
  scene?.setZoom(zoom)
}
for (const [id, fn] of Object.entries({
  home: () => {
    if (dialog.open) close()
    setTool(0)
  },
  'world-nav': () => {
    if (dialog.open) close()
    setTool(0)
  },
  'work-nav': workshop,
  'log-nav': journal,
  close,
  observe: record,
  'inspect-check': () => checks(undefined, true),
  settings: openSettings,
  audio: volume,
  region: openRegion,
  'plot-z': () => plotMode('z'),
  'plot-zeta': () => plotMode('zeta'),
  minus: () => zoomBy(-0.15),
  plus: () => zoomBy(0.15),
  full: () => {
    void (document.fullscreenElement ? document.exitFullscreen() : $('world').requestFullscreen()).catch(
      () => notify('Bu tarayıcı tam ekranı desteklemiyor.'),
    )
  },
}))
  events.set(id, fn)
events.forEach((fn, id) => ($(id).onclick = fn))
actions.forEach((_, i) => ($('tool-' + i).onclick = () => runTool(i)))
document
  .querySelectorAll<HTMLButtonElement>('[data-dir]')
  .forEach((b) => (b.onclick = () => move(b.dataset.dir!)))
document.addEventListener('keydown', (e) => {
  if (
    dialog.open ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement)?.tagName)
  )
    return
  const key = e.key.toLowerCase(),
    dir: Record<string, string> = {
      a: 'left',
      w: 'up',
      s: 'down',
      d: 'right',
      arrowleft: 'left',
      arrowright: 'right',
      arrowup: 'up',
      arrowdown: 'down',
    }
  if (dir[key]) {
    e.preventDefault()
    move(dir[key])
  } else if (!e.repeat && /^[1-5]$/.test(key)) {
    e.preventDefault()
    runTool(Number(key) - 1)
  } else if (key === 'enter' && document.activeElement === $('stage').querySelector('canvas')) {
    record()
  }
})
async function start() {
  try {
    game = await load()
    if (
      !game.journal.length &&
      !game.objects.length &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      game.motion = false
  } catch {
    canSave = false
    $('save-status').textContent = 'Kayıt açılamadı · oturum bellekte'
  }
  sync()
  persist()
  try {
    scene = await makeScene($('stage'), game, pick)
    scene.refresh()
    $('world').dataset.ready = 'true'
  } catch (e) {
    const p = document.createElement('p')
    p.className = 'note'
    p.style.margin = '80px 20px'
    p.textContent = 'Oyun sahnesi açılamadı. ' + String(e)
    $('stage').append(p)
  }
}
void start()
