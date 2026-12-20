import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain',
}
const port = Number(process.env.PORT || 4186)
const root = new URL('../docs/', import.meta.url)
createServer(async (req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname
  if (path === '/') path = '/index.html'
  const file = path.slice(1),
    ext = file.split('.').pop()
  if (!/^[\w-]+\.\w+$/.test(file) || !(ext in types)) {
    res.writeHead(404).end()
    return
  }
  try {
    const data = await readFile(new URL(file, root))
    res
      .writeHead(200, { 'content-type': types[ext], 'cache-control': 'no-cache' })
      .end(req.method === 'HEAD' ? undefined : data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('TapPostcard http://127.0.0.1:' + port))
