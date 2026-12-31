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
const people = await data('art/room-small.webp', 'image/webp')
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
  await phone.goto(file + '#' + lang)
  await phone.waitForSelector('.hello')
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
      .badge{position:absolute;left:22px;top:117px;width:333px;height:509px;border-radius:30px;background:#cae7ff url("${people}") right bottom / cover;overflow:hidden}
      .badge:before{content:'';position:absolute;inset:10px;border-radius:22px;border:2px dashed #fff9}
      h1{position:absolute;left:29px;top:39px;font-size:${zh ? 43 : 37}px;font-weight:normal;margin:0;line-height:1.22;letter-spacing:-.018em;color:#122d55}
      .tag{position:absolute;left:30px;top:156px;max-width:283px;font-size:${zh ? 23 : 22}px;line-height:1.35;color:#1b469c}
      .pic{position:absolute;left:390px;top:52px;overflow:hidden;width:292px;height:544px;border:6px solid white;border-radius:18px;background:white;box-shadow:0 0 0 1px #e5e6e1,0 8px 26px #17366216}
      .pic img{width:100%;display:block}
      .arrow{position:absolute;left:696px;top:298px;width:50px;height:50px;border-radius:50%;background:#ffda61;display:grid;place-items:center}
      .device{position:absolute;left:760px;top:23px;width:284px;height:602px;border-radius:25px;overflow:hidden;border:8px solid #17263f;box-shadow:0 0 0 2px #42516a,0 9px 24px #13285926;background:#fcfbf7}
      .device img{width:100%}
    </style></head>
    <body>
      <div class="name"><img src="${logo}" alt="">${zh ? '<img class="word" alt="放心点" src="' + wordmark + '"><span>TapPostcard</span>' : 'TapPostcard'}</div>
      <div class="badge">
        <h1>${zh ? '先看一遍<br>再自己试试' : 'Watch first.<br>Then try a tap.'}</h1>
        <div class="tag"></div>
      </div>
      <div class="pic"><img src="${await data(card)}" alt=""></div>
      <div class="arrow"><svg viewBox="0 0 40 40" width="36" height="36"><path d="M6 20H33M21 8 33 20 21 32" fill="none" stroke="#142645" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
      <div class="device"><img id="screen" alt=""></div>
    </body></html>`)
  await phone.evaluate(() => document.fonts.ready)
  const frames = []
  async function snapshot(duration, n, text) {
    await phone.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(i => i.decode().catch(() => {})))
    })
    const img =
      'data:image/png;base64,' + (await phone.screenshot({ animations: 'disabled' })).toString('base64')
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
  await snapshot(1.95, 0, zh ? '从一张练习图开始' : 'Start with a picture')
  await phone.locator('.open-banner .btn').click()
  await phone.locator('.reader').waitFor()
  await snapshot(1.8, 0, captions[0])
  await phone.locator('input[type=file]').setInputFiles(card)
  await phone.locator('.screen img').waitFor()
  await phone.locator('.see-demo').click()
  await phone.locator('.guide-screen').waitFor()
  await snapshot(1.95, 0, zh ? '放大看，要点哪里？' : 'See where to tap')
  await phone.locator('.chapter').nth(1).click()
  await snapshot(1.65, 1, zh ? '选一步，慢慢看' : 'Pause at any step')
  await phone.locator('.try-now').click()
  await phone.locator('.screen').waitFor()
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
    if (i === 2) {
      await phone.locator('.controls .soft').click()
      await phone.locator('.lens').waitFor()
      await snapshot(2, i, zh ? '在放大图上直接点' : 'Tap the close-up')
      await phone.locator('.lens').click()
    } else await click(x, y)
    await phone.locator('.screen.success').waitFor()
    await snapshot(0.42, i, caption)
    await phone.locator('.screen.success').waitFor({ state: 'hidden' })
  }
  await phone.locator('.finish').waitFor()
  await snapshot(1.6, 3, captions[4])
  await phone.locator('.choose-steps').click()
  await phone.locator('.pick-step').nth(3).click()
  await phone.evaluate(() => document.activeElement.blur())
  await snapshot(2, 0, zh ? '只选想再练的两步' : 'Choose two to revisit')
  await phone.locator('.picker-actions .soft').click()
  await phone.locator('.card-preview img').waitFor()
  // Only the public, fictional sample is used in this recording.
  // In the middle column, switch to the actual two-step review output.
  const png = await phone.locator('.card-preview img').evaluate(im => {
    const cvs = document.createElement('canvas')
    cvs.width = im.naturalWidth
    cvs.height = im.naturalHeight
    cvs.getContext('2d').drawImage(im, 0, 0)
    return cvs.toDataURL()
  })
  const original = await stage.locator('.pic img').getAttribute('src')
  async function showCard(src) {
    await stage.locator('.pic img').evaluate(async (im, src) => {
      im.src = src
      await im.decode()
    }, src)
  }
  await showCard(png)
  await phone.getByRole('checkbox').check()
  await snapshot(1.95, 0, zh ? '检查后，存成复习图' : 'Check the whole card')
  await phone.getByTestId('guide-open').click()
  await phone.getByTestId('guide-paper').waitFor()
  await snapshot(2, 0, zh ? '打印出来，边看边练' : 'Print a paper guide')
  await phone.getByTestId('guide-back').click()
  await phone.locator('.make-gif').click()
  await phone.locator('.movie-preview img').waitFor()
  await snapshot(2.2, 0, zh ? '也能发一张演示动图' : 'Or send a GIF to watch')
  await showCard(original)
  await phone.keyboard.press('Escape')
  await phone.locator('.finish .outline').first().click()
  await phone.locator('.screen').waitFor()
  await snapshot(2.1, 0, captions[5])
  await phone.locator('.back').click()
  await phone.locator('.outing-tab').click()
  await phone.locator('.bus .tile-start').waitFor()
  await showCard(await data('examples/' + lang + '/bus.png'))
  await snapshot(2.35, 0, zh ? '明天出门，先练查公交' : 'Going out? Try the bus')
  await phone.locator('.bus .tile-start').click()
  await phone.locator('.see-demo').click()
  await phone.locator('.chapter').nth(3).click()
  await snapshot(2.4, 3, zh ? '还有几站？自己试试' : 'How many stops away?')
  // Record the real guide, swipe, safety feedback, plan, and teaching views.
  // The illustration contains no pointer or answer overlay added in post.
  const sample = async selector =>
    'data:image/png;base64,' +
    (await phone.locator(selector).screenshot({ animations: 'disabled' })).toString('base64')
  await stage.evaluate(() => {
    Object.assign(document.querySelector('.pic').style, {
      height: 'auto',
      maxHeight: '554px',
      top: '50%',
      transform: 'translateY(-50%)',
    })
  })
  await phone.goto(file + '#' + lang + '/gestures/swipe')
  await phone.locator('.motion-open').click()
  await phone.locator('.motion-buttons button').last().click()
  await showCard(await sample('.gesture-guide'))
  await phone.locator('.motion-try').click()
  await snapshot(1.9, 0, zh ? '手指贴着照片，往左滑' : 'Slide a finger to the left')
  // Show the real drag in progress between the two photos. In the
  // reduced-motion view the example waits for release before changing.
  await phone.emulateMedia({ reducedMotion: 'no-preference' })
  const rect = await phone.locator('.gesture-photo').boundingBox()
  const at = n => phone.mouse.move(rect.x + rect.width * n, rect.y + rect.height / 2, { steps: 5 })
  await at(0.82)
  await phone.mouse.down()
  await at(0.45)
  await snapshot(0.8, 0, zh ? '滑动照片' : 'Swipe the photo')
  await at(0.18)
  await phone.mouse.up()
  await phone.locator('.gesture-next').waitFor()
  await snapshot(1.6, 0, zh ? '换了一张！' : 'A new photo!')
  await phone.emulateMedia({ reducedMotion: 'reduce' })
  await phone.goto(file + '#' + lang + '/safety')
  await phone.locator('.view-reminders').click()
  await showCard(await sample('.safety-summary-list'))
  await phone.locator('.safety-resume').click()
  await snapshot(2.65, 0, zh ? '收到快递短信怎么办？' : 'A text about a parcel?')
  await phone.locator('[data-choice=safer]').click()
  await snapshot(2.4, 0, zh ? '自己打开购物应用核实' : 'Check in the shopping app')
  await phone.goto(file + '#' + lang + '/plan/camera,favorite,photo')
  await phone.locator('.plan-paper').waitFor()
  await showCard(await data('examples/' + lang + '/plan.png'))
  await snapshot(2.65, 0, zh ? '一个码，三项练习' : 'Three tasks, one QR code')
  await phone.locator('.plan-class').click()
  await phone.locator('.class-reveal').waitFor()
  await snapshot(1.9, 0, zh ? '一起讲，先问问家人' : 'Ask where to tap')
  await phone.locator('.class-reveal').click()
  await snapshot(2.25, 0, zh ? '再揭开答案' : 'Then reveal the answer')
  await phone.locator('.class-end').click()
  await snapshot(2.55, 0, zh ? '把课单带回家' : 'Take the plan home')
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
      '-t',
      String(frames.reduce((total, f) => total + f.duration, 0)),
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
