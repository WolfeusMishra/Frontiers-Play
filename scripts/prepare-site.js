const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const site = path.join(root, '_site')
const webOnly = process.argv.includes('--web-only')
const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk')
const assets = [
  'index.html', 'world.js', 'emblems.js', 'tactics.js', 'frontier-ui.js',
  'frontier-ui.css', 'sw.js', 'manifest.webmanifest', 'icon.svg'
]
if (!webOnly && !fs.existsSync(apk)) throw new Error('Build the Android APK before preparing the site.')
fs.rmSync(site, { recursive: true, force: true })
fs.mkdirSync(site, { recursive: true })
for (const file of assets) fs.copyFileSync(path.join(root, file), path.join(site, file))
if (!webOnly) {
  const index = path.join(site, 'index.html')
  const marker = '<!-- FRONTIERS_ANDROID_DOWNLOAD -->'
  const html = fs.readFileSync(index, 'utf8')
  if (!html.includes(marker)) throw new Error('Android download marker missing.')
  fs.writeFileSync(index, html.replace(marker,
    '<a class="apkDownload" href="./downloads/frontiers.apk" download>Download Android APK</a>'))
  fs.mkdirSync(path.join(site, 'downloads'))
  fs.copyFileSync(apk, path.join(site, 'downloads/frontiers.apk'))
}
fs.writeFileSync(path.join(site, '.nojekyll'), '')
console.log('Prepared Frontiers site in _site')
