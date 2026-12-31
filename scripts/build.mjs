import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, writeFile, readFile } from 'node:fs/promises'
import { watch } from 'node:fs'

const read = path => readFile(path, 'utf8')
const hash = str => createHash('sha256').update(str).digest('base64')
const release = JSON.parse(await read('package.json')).version
const script = async () =>
  (
    await build({
      entryPoints: ['src/main.tsx'],
      minify: true,
      write: false,
      format: 'iife',
      bundle: true,
      charset: 'utf8',
      target: ['chrome100', 'safari16', 'firefox110'],
      legalComments: 'none',
      loader: { '.svg': 'dataurl', '.webp': 'dataurl' },
    })
  ).outputFiles[0].text.trim()

async function generate() {
  await Promise.all(['docs', 'dist'].map(path => mkdir(path, { recursive: true })))
  const js = await script()
  const css = (
    await build({
      entryPoints: ['src/styles.css'],
      loader: { '.woff': 'dataurl', '.svg': 'dataurl' },
      bundle: true,
      write: false,
      minify: true,
      charset: 'utf8',
    })
  ).outputFiles[0].text.trim()
  const legal = (
    await Promise.all(
      [
        'LICENSE',
        'art/OFL.txt',
        'node_modules/preact/LICENSE',
        'node_modules/lucide-preact/LICENSE',
        'node_modules/qr/LICENSE-MIT',
        'node_modules/gifenc/LICENSE.md',
      ].map(async path => path + '\n\n' + (await read(path)).trim()),
    )
  )
    .join('\n\n----\n\n')
    .replaceAll('\r\n', '\n')
  const svg = await read('art/icon.svg')
  const icon = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
  // A single public cover for all routes. No personal pictures or lesson data in previews.
  const site = 'https://a842869143-source.github.io/tap-postcard/'
  const coverAlt = '放心点 · TapPostcard。母女一起练习用手机。A mother and daughter practicing together.'
  function render(web) {
    const hosted = web
      ? [
          '<link rel="manifest" href="./manifest.webmanifest">',
          '<link rel="apple-touch-icon" href="./app-192.png">',
          '<meta property="og:type" content="website">',
          '<meta property="og:site_name" content="放心点 · TapPostcard">',
          `<meta property="og:url" content="${site}">`,
          `<meta property="og:image" content="${site}share.jpg">`,
          '<meta property="og:image:type" content="image/jpeg">',
          '<meta property="og:image:width" content="1280">',
          '<meta property="og:image:height" content="640">',
          `<meta property="og:image:alt" content="${coverAlt}">`,
          '<meta name="twitter:card" content="summary_large_image">',
          `<meta name="twitter:image" content="${site}share.jpg">`,
          `<meta name="twitter:image:alt" content="${coverAlt}">`,
        ].join('')
      : ''
    return (
      '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">\n' +
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' blob: data:; font-src data:; manifest-src 'self'; worker-src 'self' blob:; style-src 'unsafe-inline'; script-src 'sha256-" +
      hash(js) +
      '\'">\n' +
      '<meta name="application-version" content="' +
      release +
      '">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#fcfbf7">' +
      '<meta name="description" content="把手机截图做成家人能点着练的图片。TapPostcard turns screenshots into a picture your family can practice on. No accounts or uploads.">' +
      '<meta property="og:title" content="放心点 · TapPostcard"><meta property="og:description" content="发给家人的练习图，点错也没关系。Try a phone task without sending or changing anything.">' +
      '<link rel="icon" href="' +
      icon +
      '">' +
      hosted +
      '<title>放心点 · TapPostcard</title><style>' +
      css +
      '</style></head><body><div id="app"></div>' +
      '<noscript>请启用 JavaScript。Please enable JavaScript to practice.</noscript>' +
      '<script>' +
      js +
      '</script>\n<!--\n' +
      legal.replaceAll('-->', '-- >') +
      '\n--></body></html>\n'
    )
  }
  const home = render(true)
  const manifest = await read('art/manifest.webmanifest')
  const icons = JSON.parse(manifest)
    .icons.filter(icon => icon.type === 'image/png')
    .map(icon => icon.src)
  const iconVersion = (
    await Promise.all(icons.map(async name => hash(await readFile('art/' + name))))
  ).join('')
  const version = hash(home + manifest + iconVersion + svg + (await read('scripts/worker.js'))).slice(
    0,
    16,
  )
  await Promise.all([
    writeFile('docs/.nojekyll', ''),
    writeFile('docs/index.html', home),
    copyFile('art/share.jpg', 'docs/share.jpg'),
    writeFile('docs/icon.svg', svg),
    ...icons.map(name => copyFile('art/' + name, 'docs/' + name)),
    writeFile('docs/manifest.webmanifest', manifest),
    writeFile('docs/sw.js', (await read('scripts/worker.js')).replace('__VERSION__', version)),
    writeFile('dist/TapPostcard.html', render(false)),
  ])
  console.log(
    'Built offline file and static site (' + Math.round(Buffer.byteLength(home) / 1024) + ' KiB).',
  )
}

await generate()
if (process.argv.includes('--watch')) {
  await import('./serve.mjs')
  let timer
  for (const folder of ['src', 'art'])
    watch(folder, () => {
      clearTimeout(timer)
      timer = setTimeout(() => generate().catch(console.error), 120)
    })
}
