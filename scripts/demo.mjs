// Release walkthrough from real, offline app interactions. Requires ffmpeg.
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
const people = await data('art/family.webp', 'image/webp')
const rounded = await data('art/card-latin.woff', 'font/woff')
const display = await data('art/card-sc.woff', 'font/woff')
const wordmark = await data('art/wordmark.svg', 'image/svg+xml')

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
  await stage.setContent(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
    <style>
      @font-face{font-family:Rounded;src:url("${rounded}")}
      @font-face{font-family:DisplaySC;src:url("${display}")}
      *{box-sizing:border-box}
      body{margin:0;background:#fcfbf7;color:#192d52;font-family:Rounded,DisplaySC,"Noto Sans SC","Microsoft YaHei",sans-serif;overflow:hidden}
      .name{position:absolute;display:flex;align-items:center;gap:11px;left:44px;top:42px;font-size:31px}
      .name img{width:54px}
      .name .word{width:107px}
      .name span{font-size:21px;color:#53627a;align-self:flex-end;margin-bottom:8px}
      .badge{position:absolute;left:22px;top:117px;width:333px;height:509px;border-radius:30px;background:radial-gradient(ellipse at 91% 62%,#648cf0 0%,#325ed9 50%,#2449c5 81%);overflow:hidden}
      .badge:before{content:'';position:absolute;inset:10px;border-radius:22px;border:1.6px dashed #b7d2ffb0}
      h1{position:absolute;left:29px;top:39px;font-size:${zh ? 43 : 37}px;font-weight:normal;margin:0;line-height:1.22;letter-spacing:-.018em;color:#fff}
      .tag{position:absolute;left:30px;top:182px;max-width:283px;font-size:${zh ? 23 : 22}px;line-height:1.35;color:#ffdf78}
      .people{width:297px;position:absolute;bottom:-7px;left:23px}
      .stars{width:270px;position:absolute;bottom:148px;left:16px}
      .pic{position:absolute;left:390px;top:52px;overflow:hidden;width:292px;height:544px;border:6px solid white;border-radius:18px;background:white;box-shadow:0 0 0 1px #e5e6e1,0 8px 26px #17366216}
      .pic img{width:100%;display:block}
      .arrow{position:absolute;left:696px;top:298px;width:50px;height:50px;border-radius:50%;background:#ffda61;display:grid;place-items:center}
      .device{position:absolute;left:760px;top:23px;width:284px;height:602px;border-radius:25px;overflow:hidden;border:8px solid #17263f;box-shadow:0 0 0 2px #42516a,0 9px 24px #13285926;background:#fcfbf7}
      .device img{width:100%}
    </style></head>
    <body>
      <div class="name"><img src="${logo}" alt="">${zh ? '<img class="word" alt="放心点" src="' + wordmark + '"><span>TapPostcard</span>' : 'TapPostcard'}</div>
      <div class="badge">
        <h1>${zh ? '发给家人的图<br>也能点着练' : 'A picture you<br>can practice on'}</h1>
        <div class="tag"></div>
        <svg class="stars" viewBox="0 0 260 103"><path d="M31 20Q32 37 47 38Q32 39 31 56Q30 39 15 38Q30 37 31 20" fill="#ffda61"/><path d="M53 9Q54 19 63 20Q54 21 53 31Q52 21 43 20Q52 19 53 9" fill="white"/></svg>
        <img class="people" src="${people}" alt="">
      </div>
      <div class="pic"><img src="${await data(card)}" alt=""></div>
      <div class="arrow"><svg viewBox="0 0 40 40" width="36" height="36"><path d="M6 20H33M21 8 33 20 21 32" fill="none" stroke="#142645" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
      <div class="device"><img id="screen" alt=""></div>
    </body></html>`)
  await phone.evaluate(() => document.fonts.ready)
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
        document.querySelector('.pic').scrollTop = Math.max(0, n * 194 - 55)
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
        '练完了，照片没发出',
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
