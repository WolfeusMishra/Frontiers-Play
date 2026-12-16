const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const site = path.join(root, '_site')
const assets = [
  'index.html', 'world.js', 'emblems.js', 'tactics.js', 'frontier-ui.js',
  'frontier-ui.css', 'sw.js', 'manifest.webmanifest', 'icon.svg'
]
fs.rmSync(site, { recursive: true, force: true })
fs.mkdirSync(site, { recursive: true })
for (const file of assets) fs.copyFileSync(path.join(root, file), path.join(site, file))
fs.writeFileSync(path.join(site, '.nojekyll'), '')
console.log('Prepared browser game in _site')
