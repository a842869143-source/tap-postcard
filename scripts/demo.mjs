// Optional README animation from real, offline app interactions. Requires ffmpeg.
// The screenshots are never taken from an existing browser profile.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const winChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER || (existsSync(winChrome) ? winChrome : undefined),
})
const file = pathToFileURL(resolve('dist/TapPostcard.html')).href
const data = async (path, mime = 'image/png') =>
  'data:' + mime + ';base64,' + (await readFile(path)).toString('base64')
const logo = await data('art/icon.svg', 'image/svg+xml')
const people = await data('art/hello.svg', 'image/svg+xml')

async function film(lang) {
  const dir = resolve('dist/qa', 'film-' + lang)
  await mkdir(dir, { recursive: true })
  const card = 'examples/' + lang + '/photo.png'
  const zh = lang === 'zh'
  const phone = await browser.newPage({
    viewport: { width: 390, height: 848 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  })
  const stage = await browser.newPage({ viewport: { width: 1080, height: 648 } })
  await phone.context().setOffline(true)
  await stage.context().setOffline(true)
  await phone.goto(file + '#' + lang + '/open')
  await phone.waitForSelector('.reader')
  await stage.setContent(
    '<!doctype html><html><head><style>' +
      '*{box-sizing:border-box}body{margin:0;background:#e2edff;color:#132859;font-family:"Segoe UI","Microsoft YaHei",sans-serif;overflow:hidden}' +
      '.name{position:absolute;left:42px;top:54px;display:flex;align-items:center;font-size:28px;font-weight:800;gap:13px;letter-spacing:-1px}' +
      '.name img{width:50px}.small{font-size:18px;color:#35578c;margin-left:-3px}' +
      'h1{position:absolute;left:42px;top:144px;font-weight:800;margin:0;font-size:' +
      (zh ? 43 : 42) +
      'px;line-height:1.3;letter-spacing:-1.6px}' +
      '.tag{position:absolute;left:42px;top:300px;max-width:305px;font-size:23px;font-weight:650;line-height:1.42;color:#214ed4}' +
      '.people{width:366px;position:absolute;bottom:0;left:3px}' +
      '.pic{position:absolute;left:385px;top:52px;overflow:hidden;width:295px;height:544px;border:6px solid white;border-radius:18px;background:white;box-shadow:0 8px 26px #13285929}' +
      '.pic img{width:100%;display:block}.arrow{position:absolute;left:692px;top:295px;width:55px;height:55px;border-radius:50%;background:#214ed4;display:grid;place-items:center}' +
      '.device{position:absolute;left:760px;top:20px;width:282px;height:607px;border-radius:23px;overflow:hidden;border:7px solid #112955;box-shadow:0 8px 25px #13285929;background:#f7f9ff}' +
      '.device img{width:100%}</style></head>' +
      '<body><div class="name"><img src="' +
      logo +
      '">' +
      (zh ? '放心点<span class="small">TapPostcard</span>' : 'TapPostcard') +
      '</div>' +
      '<h1>' +
      (zh ? '发给家人的图<br>也能点着练' : 'A picture you<br>can practice on') +
      '</h1>' +
      '<div class="tag"></div><img class="people" src="' +
      people +
      '">' +
      '<div class="pic"><img src="' +
      (await data(card)) +
      '"></div>' +
      '<div class="arrow"><svg viewBox="0 0 40 40" width="38" height="38"><path d="M6 20H33M21 8 33 20 21 32" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg></div>' +
      '<div class="device"><img id="screen"></div></body></html>',
  )
  const frames = []
  async function snapshot(duration, n, text) {
    const img = 'data:image/png;base64,' + (await phone.screenshot()).toString('base64')
    const name = 'frame-' + frames.length + '.png'
    await stage.evaluate(
      async ({ text, img, n }) => {
        const s = document.querySelector('#screen')
        s.src = img
        await s.decode()
        document.querySelector('.tag').textContent = text
        document.querySelector('.pic').scrollTop = Math.max(0, n * 196 - 67)
        await document.fonts.ready
      },
      { text, img, n },
    )
    await stage.screenshot({ path: resolve(dir, name) })
    frames.push({ name, duration })
  }
  const captions = zh
    ? [
        '保存图片，再选这张图',
        '点错了？没关系',
        '看一遍，跟着点',
        '放心按下「发送」',
        '没发照片，练会了步骤',
        '关掉提示，再试一遍',
      ]
    : [
        'Open the saved picture',
        'A missed tap is okay',
        'Follow the circles',
        'Even Send is pretend',
        'Nothing was sent',
        'Try with the circles off',
      ]
  await snapshot(1.65, 0, captions[0])
  await phone.locator('input[type=file]').setInputFiles(card)
  await phone.locator('.screen img').waitFor()
  const steps = [
    [330, 576],
    [66, 488],
    [182, 201],
    [315, 62],
  ]
  for (const [i, [x, y]] of steps.entries()) {
    const b = await phone.locator('.screen').boundingBox()
    const click = (x, y) => phone.mouse.click(b.x + (x * b.width) / 360, b.y + (y * b.height) / 622)
    const caption = captions[i === 3 ? 3 : 2]
    await snapshot(i === 3 ? 1.7 : 1.18, i, caption)
    if (!i) {
      await click(80, 380)
      await snapshot(1.28, i, captions[1])
    }
    await click(x, y)
    await phone.locator('.screen.success').waitFor()
    await snapshot(0.42, i, caption)
    await phone.locator('.screen.success').waitFor({ state: 'hidden' })
  }
  await phone.locator('.finish').waitFor()
  await snapshot(1.6, 3, captions[4])
  await phone.locator('.finish .outline').first().click()
  await phone.locator('.screen').waitFor()
  await snapshot(1.75, 0, captions[5])
  await phone.close()
  await stage.close()
  await writeFile(
    resolve(dir, 'frames.txt'),
    frames.map(f => "file '" + f.name + "'\nduration " + f.duration).join('\n') +
      "\nfile '" +
      frames.at(-1).name +
      "'\n",
  )
  const base = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '1',
    '-i',
    'frames.txt',
  ]
  execFileSync(
    'ffmpeg',
    [
      ...base,
      '-filter_complex',
      'split[a][b];[a]palettegen=max_colors=224[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-fps_mode',
      'vfr',
      '-loop',
      '0',
      resolve('media/demo-' + lang + '.gif'),
    ],
    { cwd: dir, windowsHide: true },
  )
  execFileSync(
    'ffmpeg',
    [
      ...base,
      '-vf',
      'fps=25,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      resolve('dist/TapPostcard-demo-' + lang + '.mp4'),
    ],
    { cwd: dir, windowsHide: true },
  )
}
try {
  for (const lang of ['zh', 'en']) await film(lang)
} finally {
  await browser.close()
}
