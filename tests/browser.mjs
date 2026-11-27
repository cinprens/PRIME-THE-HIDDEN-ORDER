import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const target = process.env.PRIME_TEST_URL || pathToFileURL(path.resolve('dist/PRIME.html')).href
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: [
    '--disable-background-networking',
    '--enable-precise-memory-info',
    '--enable-unsafe-swiftshader',
    '--no-first-run',
  ],
})
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: 'tr-TR',
})
const page = await ctx.newPage(),
  errors = [],
  external = [],
  steps = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (r) => {
  if (/^https?:/.test(r.url()) && !['localhost', '127.0.0.1'].includes(new URL(r.url()).hostname))
    external.push(r.url())
})
await fs.mkdir('test-results', { recursive: true })
const log = (s) => {
  steps.push(s)
  console.log(s)
}
async function state() {
  return page.evaluate(
    () =>
      new Promise((res, rej) => {
        const q = indexedDB.open('prime-hidden-order', 1)
        q.onsuccess = () => {
          const db = q.result,
            r = db.transaction('worlds').objectStore('worlds').get('atlas')
          r.onsuccess = () => {
            db.close()
            res(JSON.parse(r.result))
          }
          r.onerror = () => rej(r.error)
        }
      }),
  )
}
async function saved() {
  await page.waitForFunction(
    () => document.querySelector('#save-status')?.textContent === 'Yerel kayıt güncel',
  )
}
async function metric(targetPage = page, targetContext = ctx) {
  const cdp = await targetContext.newCDPSession(targetPage)
  await cdp.send('HeapProfiler.collectGarbage')
  const heap = await cdp.send('Runtime.getHeapUsage')
  await cdp.detach()
  const begin = await targetPage.evaluate(() => document.querySelector('#stage').sceneMetrics.frames)
  await targetPage.waitForTimeout(3200)
  const times = await targetPage.evaluate((start) => {
    const m = document.querySelector('#stage').sceneMetrics
    return m.deltas.slice(-Math.max(1, m.frames - start))
  }, begin)
  const sorted = times.slice().sort((a, b) => a - b)
  let browserPrivateBytes = null
  if (process.platform === 'win32') {
    const session = await browser.newBrowserCDPSession()
    const info = await session.send('SystemInfo.getProcessInfo')
    await session.detach()
    const ids = info.processInfo.map((p) => p.id).filter(Number.isSafeInteger)
    const command =
      '(Get-Process -Id ' +
      ids.join(',') +
      ' -ErrorAction SilentlyContinue | Measure-Object -Property PrivateMemorySize64 -Sum).Sum'
    browserPrivateBytes = Number(
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
        encoding: 'utf8',
        windowsHide: true,
      }).trim(),
    )
  }
  return {
    meanFPS: +((1000 * times.length) / times.reduce((a, b) => a + b, 0)).toFixed(1),
    p95FrameMs: +sorted[Math.floor(0.95 * (sorted.length - 1))].toFixed(1),
    jsHeapBytes: heap.usedSize,
    browserPrivateBytes,
  }
}
try {
  await page.goto(target)
  await page.waitForSelector('#world[data-ready=true]', { timeout: 25000 })
  await saved()
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true })
  const base = await state(),
    initialBytes = Buffer.byteLength(JSON.stringify(base))
  assert.equal(await page.locator('#prime-count').innerText(), '11')
  assert.match(await page.locator('#obj-val').innerText(), /13/)
  log('İlk ada ve seçili kristal')
  await page.locator('#settings').click()
  const renderer = await page.locator('#modal-content .note').innerText()
  await page.locator('#close').click()
  const baseline = await metric()
  await page.locator('#tool-4').click()
  await page.locator('#run-object').click()
  assert.match(await page.locator('#verdict').innerText(), /13 bu sayı alanında asal/)
  await page.locator('#close').click()
  log('Asal kristalin bağımsız denetimi')
  await page.keyboard.press('d')
  await saved()
  assert.equal((await state()).player, 27)
  log('Klavyeyle hareket ve hücre seçimi')
  await page.locator('#observe').click()
  await saved()
  assert.equal((await state()).journal.filter((x) => x.type === 'observation').length, 1)
  await page.locator('#observe').click()
  await saved()
  assert.equal((await state()).journal.filter((x) => x.type === 'observation').length, 1)
  log('Gözlem ve yinelenen kayıt engeli')
  const screen = await page.locator('#stage canvas').boundingBox()
  await page.mouse.click(screen.x + screen.width * 0.52, screen.y + screen.height * 0.56)
  await saved()
  assert.notEqual((await state()).player, 27)
  log('İzometrik hücreye fareyle seçim')
  await page.locator('#tool-2').click()
  await page.fill('[name=name]', 'Deney i')
  await page.fill('[name=im]', '1')
  await page.click('#obj-form button[type=submit]')
  await saved()
  const obj = (await state()).objects[0]
  assert.equal(obj.im, 1)
  assert.equal(await page.locator('#obj-name').innerText(), 'Deney i')
  log('Karmaşık nesne oluşturma')
  await page.locator('#tool-2').click()
  await page.selectOption('#object-type', 'zeta')
  await page.fill('[name=name]', 'Zeta sıfır örneği')
  await page.fill('[name=re]', '1')
  await page.click('#obj-form button[type=submit]')
  assert.match(await page.locator('#form-error').innerText(), /kutbu/)
  await page.fill('[name=re]', '0')
  await page.click('#obj-form button[type=submit]')
  await saved()
  assert.match(await page.locator('#obj-val').innerText(), /-0,5/)
  log('Zeta değerinin hesaplanması ve kutbun reddi')
  await page.locator('#tool-3').click()
  await page.selectOption('#op', 'add')
  await page.selectOption('#operand-a', 'n2')
  await page.selectOption('#operand-b', 'n3')
  await page.selectOption('#operand-c', 'n5')
  await page.locator('#rel-form button').click()
  await page.locator('#run').click()
  assert.match(await page.locator('#verdict').innerText(), /Tekil eşitlik doğrulandı/)
  log('Bağımsız doğrulayıcı ve tekil eşitlik')
  await page.click('#edit-claim')
  await page.selectOption('#operand-c', 'n6')
  await page.locator('#rel-form button').click()
  await page.click('#run')
  assert.match(await page.locator('#verdict').innerText(), /Uyuşmazlık/)
  await page.click('#close')
  log('İlişki düzenleme ve yanlış iddianın reddi')
  await page.click('#log-nav')
  assert.match(await page.locator('#modal-content').innerText(), /Uyuşmazlık/)
  await page.click('#close')
  await page.click('#plot-z')
  assert.equal(await page.getAttribute('#plot-z', 'aria-pressed'), 'true')
  await page.click('#plot-zeta')
  const ro = await page.locator('#readout').innerText()
  await page.locator('#plot').focus()
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await page.locator('#readout').innerText(), ro)
  log('Günlük ve etkileşimli karmaşık düzlem')
  await page.click('#plus')
  assert.equal(await page.locator('#zoom').innerText(), '115%')
  await page.click('#minus')
  await page.click('#region')
  await page.click('#next')
  await saved()
  assert.equal((await state()).region, 1)
  await page.click('#region')
  await page.click('#prev')
  await saved()
  assert.equal((await state()).region, 0)
  log('Ada geçişi ve yakınlaştırma')
  await page.click('#settings')
  await page.locator('#label-toggle').uncheck()
  await page.locator('#sound-toggle').check()
  await page.click('#close')
  await saved()
  const before = await state()
  await page.reload()
  await page.waitForSelector('#world[data-ready=true]')
  await saved()
  assert.deepEqual(await state(), before)
  log('Yeniden açılışta IndexedDB kaydının korunması')
  const active = await metric()
  const twin = await ctx.newPage()
  await twin.goto(target)
  await twin.waitForSelector('#world[data-ready=true]')
  await page.click('#audio')
  await saved()
  const recentSave = await state()
  await twin.click('#settings')
  await twin.locator('#label-toggle').check()
  await twin.waitForFunction(() =>
    document.querySelector('#save-status').textContent.includes('başarısız'),
  )
  assert.deepEqual(await state(), recentSave)
  await twin.close()
  log('İki sekmede eski kayıtla üzerine yazmanın önlenmesi')

  const stressContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  })
  const dense = await stressContext.newPage()
  await dense.goto(target)
  await dense.waitForSelector('#world[data-ready=true]')
  const stressBytes = await dense.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const r = indexedDB.open('prime-hidden-order', 1)
      r.onsuccess = () => resolve(r.result)
    })
    const s = await new Promise((resolve) => {
      const r = db.transaction('worlds').objectStore('worlds').get('atlas')
      r.onsuccess = () => resolve(JSON.parse(r.result))
    })
    s.objects = Array.from({ length: 256 }, (_, i) => ({
      id: 'o' + i,
      kind: 'complex',
      name: 'Yapı ' + i,
      re: i / 10,
      im: i % 43,
      region: 0,
      tile: i % 36,
    }))
    s.relations = Array.from({ length: 256 }, (_, i) => ({
      id: 'r' + i,
      a: 'o' + i,
      b: 'n' + ((i % 36) + 1),
      c: 'o' + (255 - i),
      op: 'add',
    }))
    s.journal = Array.from({ length: 1000 }, (_, i) => ({
      id: 'j' + i,
      time: 1700000000000 + i,
      text: 'Örnek ' + i,
      type: 'observation',
      detail: 'Ada 1 · Gözlem ' + i,
    }))
    const json = JSON.stringify(s)
    await new Promise((resolve, reject) => {
      const tx = db.transaction('worlds', 'readwrite')
      tx.objectStore('worlds').put(json, 'atlas')
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return new TextEncoder().encode(json).length
  })
  await dense.reload()
  await dense.waitForSelector('#world[data-ready=true]')
  assert.equal(await dense.locator('#obj-count').innerText(), '256')
  const stress = await metric(dense, stressContext)
  await stressContext.close()
  log('256 nesne, 256 ilişki ve 1.000 günlük kaydıyla yoğunluk testi')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.locator('[data-dir=left]').click()
  await saved()
  log('Dar ekran düzeni ve dokunmatik hareket')
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  log('Dış ağ isteği ve çalışma zamanı hatası sayısı sıfır')
  const report = {
    browser: await browser.version(),
    platform: process.platform,
    viewport: '1440 × 900',
    renderer,
    baseline,
    active,
    stress,
    stressBytes,
    initialBytes,
    playedBytes: Buffer.byteLength(JSON.stringify(before)),
    errors,
    externalRequests: external.length,
    checks: steps,
    health: 'passed',
  }
  await fs.writeFile('test-results/browser.json', JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report))
} finally {
  await browser.close()
}
