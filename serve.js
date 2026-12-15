const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const files = {
  'index.html': 'text/html; charset=utf-8',
  'world.js': 'text/javascript; charset=utf-8',
  'tactics.js': 'text/javascript; charset=utf-8',
  'emblems.js': 'text/javascript; charset=utf-8',
  'frontier-ui.js': 'text/javascript; charset=utf-8',
  'frontier-ui.css': 'text/css; charset=utf-8',
  'sw.js': 'text/javascript; charset=utf-8',
  'manifest.webmanifest': 'application/manifest+json',
  'icon.svg': 'image/svg+xml'
}
const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
http.createServer((req, res) => {
  let file
  try {
    file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  } catch {
    res.writeHead(400).end()
    return
  }
  if (!['GET', 'HEAD'].includes(req.method) || !Object.hasOwn(files, file)) {
    res.writeHead(404).end()
    return
  }
  fs.readFile(path.join(__dirname, file), (err, data) => {
    if (err) { res.writeHead(500).end(); return }
    res.writeHead(200, { 'Content-Type': files[file], 'Cache-Control': 'no-cache' })
    res.end(req.method === 'HEAD' ? undefined : data)
  })
}).listen(port, host, () => console.log(`Frontiers is available at http://${host}:${port}`))
