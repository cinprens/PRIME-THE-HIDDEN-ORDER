import fs from 'node:fs/promises'
import path from 'node:path'
const root = path.resolve('dist')
let html = await fs.readFile(path.join(root, 'index.html'), 'utf8')
const js = html.match(/<script[^>]*?src="([^"]+)"[^>]*><\/script>/),
  css = html.match(/<link[^>]*?href="([^"]+\.css)"[^>]*>/)
if (!js || !css) throw Error('Derleme çıktısı eksik.')
const code = (await fs.readFile(path.join(root, js[1]), 'utf8')).replace(/<\/script/gi, '<\\/script')
const style = await fs.readFile(path.join(root, css[1]), 'utf8')
html = html
  .replace(js[0], '')
  .replace(css[0], () => '<style>' + style + '</style>')
  .replace('</body>', () => '<script type="module">' + code + '</script></body>')
await fs.writeFile(path.join(root, 'PRIME.html'), html)
