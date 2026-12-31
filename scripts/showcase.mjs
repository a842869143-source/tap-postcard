// Render the bilingual GitHub feature panel from a real offline session.
// The example is fictional. No user profile, network or clipboard is used.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER || (existsSync(chrome) ? chrome : undefined),
})
const base = pathToFileURL(resolve('dist/TapPostcard.html')).href
const data = (buf, mime = 'image/png') => 'data:' + mime + ';base64,' + buf.toString('base64')
const sc = data(await readFile('art/card-sc.woff'), 'font/woff')
const rounded = data(await readFile('art/card-latin.woff'), 'font/woff')
const park = data(await readFile('art/park.webp'), 'image/webp')
const garden = data(await readFile('art/garden.webp'), 'image/webp')

async function savePanel(panel, name, lang, small) {
  await panel.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(im => im.decode()))
  })
  const shot = await panel.screenshot({ omitBackground: true })
  const webp = await panel.evaluate(async src => {
    const im = new Image()
    im.src = src
    await im.decode()
    const c = document.createElement('canvas')
    c.width = im.naturalWidth
    c.height = im.naturalHeight
    c.getContext('2d').drawImage(im, 0, 0)
    return c.toDataURL('image/webp', 0.93).split(',')[1]
  }, data(shot))
  await writeFile(
    'media/post/' + name + '-' + lang + (small ? '-small' : '') + '.webp',
    Buffer.from(webp, 'base64'),
  )
}

async function draw(lang) {
  const zh = lang === 'zh'
  const page = await browser.newPage({
    offline: true,
    reducedMotion: 'reduce',
    deviceScaleFactor: 2,
    viewport: { width: 390, height: 804 },
  })
  await page.goto(base + '#' + lang + '/photo/watch')
  await page.locator('.chapter').nth(2).click()
  await page.locator('.walk[data-step="2"]').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(im => im.decode()))
  })
  const watch = data(await page.screenshot({ animations: 'disabled' }))
  await page.locator('.try-now').click()
  for (let i = 0; i < 4; i++)
    await page.locator('.practice[data-step="' + i + '"] .screen').press('Enter')
  await page.locator('.choose-steps').click()
  for (const i of [2, 3]) await page.locator('.pick-step').nth(i).click()
  await page.setViewportSize({ width: 520, height: 1040 })
  await page.evaluate(() => document.activeElement.blur())
  await page
    .locator('.pick-list img')
    .first()
    .evaluate(im => im.decode())
  const picker = data(await page.locator('dialog').screenshot({ animations: 'disabled' }))
  await page.close()
  const panel = await browser.newPage({ offline: true, deviceScaleFactor: 1.5 })
  for (const small of [false, true]) {
    await panel.setViewportSize(small ? { width: 820, height: 847 } : { width: 1290, height: 626 })
    await panel.setContent(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
  <style>
    @font-face{font-family:Card;src:url('${sc}')}
    @font-face{font-family:Rounded;src:url('${rounded}')}
    *{box-sizing:border-box}
    html,body{margin:0;width:100%;height:100%;overflow:hidden}
    body{position:relative;background:#dceeff;border-radius:38px;isolation:isolate;color:#103463;
      font-family:Rounded,Card,"Noto Sans SC","Microsoft YaHei",sans-serif}
    body::before{content:'';position:absolute;inset:0;background:url('${garden}') 5% top / 238% auto no-repeat;
      transform:scaleX(-1);opacity:.72;z-index:-1}
    body::after{content:'';position:absolute;inset:13px;border:2px dashed #ffffffce;border-radius:28px;z-index:-1}
    img{display:block;width:100%}
    .phone,.card{position:absolute;overflow:hidden;box-shadow:0 24px 44px -9px #20385f44,0 1px 3px #243c5d55}
    .phone{top:38px;left:87px;width:276px;transform:rotate(-4deg);border:8px solid #193254;border-radius:36px}
    .card{top:52px;right:56px;width:410px;transform:rotate(4deg);border-radius:24px;background:white}
    .copy{position:absolute;top:172px;left:386px;width:408px;text-align:center}
    h2{font-size:${zh ? 53 : 50}px;letter-spacing:-.018em;margin:0;line-height:1.3;font-weight:normal}
    p{margin:44px auto 0;display:inline-flex;gap:13px;align-items:center;font-size:33px;
       color:white;background:#244dcc;line-height:1.18;padding:16px 34px 18px;border-radius:60px;box-shadow:0 5px 0 #113c99}
    svg{width:26px;fill:white}
    @media(max-width:880px){
      .copy{top:43px;left:30px;width:760px}
      h2{font-size:${zh ? 54 : 47}px;letter-spacing:0}
      .wide{display:none}
      .phone{width:279px;top:234px;left:44px}
      .card{top:257px;right:42px;width:397px}
      p{margin:21px 0 0;font-size:31px;padding:13px 29px}
    }
  </style></head>
  <body>
   <div class="phone"><img src="${watch}"></div>
   <div class="copy"><h2>${zh ? '看清怎么点，<br class="wide">只练最后两步' : 'Watch first.<br class="wide"> Retry two steps.'}</h2>
    <p><svg viewBox="0 0 30 34"><path d="M2 5Q2 0 7 2L28 14Q32 17 28 20L7 32Q2 34 2 29Z"/></svg>${zh ? '看发照片演示' : 'Watch the demo'}</p>
   </div>
   <div class="card"><img src="${picker}"></div>
  </body></html>`)
    await savePanel(panel, 'review', lang, small)
  }
  await panel.close()
}

// The editor, one-step PNG, and bus print page in these panels are the real
// sample and its real outputs. The print preview uses the app's @media print.
async function features(lang) {
  const page = await browser.newPage({
    offline: true,
    reducedMotion: 'reduce',
    deviceScaleFactor: 1.5,
    viewport: { width: 1060, height: 1400 },
  })
  const zh = lang === 'zh'
  const path = 'media/post/sunflower-' + lang + '.png'
  const card = data(await readFile(path))
  await page.goto(base + '#' + lang + '/open')
  await page.locator('input[type=file]').setInputFiles(path)
  await page.locator('.screen').press('Enter')
  await page.locator('.finish-extras button').last().click()
  await page.locator('.edit-layout').waitFor()
  await page.evaluate(async () => {
    document.activeElement.blur()
    await document.fonts.ready
  })
  const ratio = await page.locator('.edit-layout').evaluate(el => el.clientWidth / el.clientHeight)
  const editor = data(await page.locator('.edit-layout').screenshot({ animations: 'disabled' }))
  await page.goto(base + '#' + lang + '/sheet/outing')
  await page.locator('.open-book').click()
  await page.getByTestId('guide-print').filter({ visible: true }).waitFor()
  await page.emulateMedia({ media: 'print' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(im => im.decode()))
  })
  const bus = data(await page.locator('.guide-paper').nth(1).screenshot({ animations: 'disabled' }))
  await page.close()
  const panel = await browser.newPage({ offline: true, deviceScaleFactor: 1.5 })
  const common = `<html lang="${lang}"><meta charset="utf-8"><style>
    @font-face{font-family:Card;src:url('${sc}')}
    @font-face{font-family:Rounded;src:url('${rounded}')}
    *{box-sizing:border-box}
    html,body{margin:0;width:100%;height:100%;overflow:hidden}
    html{background:rgba(255,255,255,.001)}
    body{position:relative;isolation:isolate;border-radius:38px;color:#162f55;
      font-family:Rounded,Card,"Noto Sans SC","Microsoft YaHei",sans-serif}
    img{display:block;width:100%}
    h2,p{margin:0;font-weight:normal}
    .paper{position:absolute;box-shadow:0 16px 32px #3e321925,0 2px 4px #2d312627}
  `
  for (const small of [false, true]) {
    await panel.setViewportSize(small ? { width: 820, height: 772 } : { width: 1290, height: 540 })
    await panel.setContent(
      '<!doctype html>' +
        common +
        `
      body{color:#0e4943;background:#d6f0eb url('${park}') center 66%/cover}
      .paper{width:341px;top:42px;left:505px;transform:rotate(-5deg);padding:16px;background:#fff}
      .paper::before,.paper::after{content:'';position:absolute;inset:0;border:1px solid #c7d9d3;background:#fffffb;z-index:-1}
      .paper::before{transform:rotate(9deg);box-shadow:0 15px 30px #1531422b}
      .paper::after{transform:rotate(4deg)}
      .paper img{position:relative;box-shadow:0 0 0 16px white}
      .copy{position:absolute;left:54px;top:130px;width:429px}
      h2{font-size:${zh ? 54 : 51}px;line-height:1.16;letter-spacing:-.025em}
      p{font-size:${zh ? 31 : 32}px;margin:20px 0 34px}
      span{background:#096756;border-radius:72px;color:white;display:inline-flex;gap:16px;font-size:32px;align-items:center;box-shadow:0 5px 0 #0a4c44;padding:14px 31px 16px;}
      svg{width:32px;stroke-linecap:round;stroke-linejoin:round}
      @media(max-width:880px){
        body{background-position:91% center}
        .copy{left:42px;top:48px;width:750px}
        h2{font-size:62px}
        p{font-size:35px;margin:13px 0}
        .paper{width:346px;top:255px;left:59px}
        span{position:absolute;top:580px;left:379px;font-size:32px;border:4px solid #fff}
      }
    </style><body>
     <div class="paper"><img src="${bus}"></div>
     <div class="copy">
       <h2>${zh ? '纸上看，手机练' : 'From page to tap'}</h2>
       <p>${zh ? '8 项练习，每项一页' : 'Eight tasks, one per page'}</p>
       <span><svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6ZM17 11.5h1"/></svg>${zh ? '打开图解 PDF' : 'Open the PDF'}</span>
     </div>
    </body></html>`,
    )
    await savePanel(panel, 'handbook', lang, small)
    await panel.setViewportSize(
      small
        ? { width: 820, height: Math.round(126 + 748 / ratio) }
        : { width: 1290, height: Math.round(147 + 748 / ratio) },
    )
    await panel.setContent(
      '<!doctype html>' +
        common +
        `
      body{background:#fff0ce radial-gradient(#ddb97457 1px, transparent 1.7px) 0 0/24px 24px}
      .studio{left:40px;top:105px;width:748px;border-radius:24px;overflow:hidden;background:white}
      .card{right:78px;top:49%;width:354px;transform:translateY(-50%) rotate(5deg);background:white}
      .card:before{content:'';position:absolute;left:27%;top:-19px;height:39px;width:46%;background:repeating-linear-gradient(90deg,#f4bd4c 0px 11px,#fdda77 11px 15px);opacity:.87}
      .labels{position:absolute;inset:28px 0 auto;display:grid;grid-template-columns:64% 36%;text-align:center;font-size:39px}
      .labels p{white-space:nowrap;}
      .arrow{position:absolute;left:751px;top:48%;width:111px;filter:drop-shadow(0 2px 4px #fff)}
      .note{position:absolute;top:calc(49% + 266px);right:18px;width:469px;text-align:center;font-size:26px;color:#794810}
      @media(max-width:880px){
        .studio{left:36px;top:88px;width:748px}
        .labels{inset:22px 0 auto;display:block;font-size:41px}
        .card{display:none}
        .labels p+p,.arrow,.note{display:none}
      }
    </style>
    <body>
      <div class="labels"><p>${zh ? '在截图上标位置' : 'Mark the spot'}</p><p>${zh ? '存成一张练习图' : 'Save one picture'}</p></div>
      <div class="studio paper"><img src="${editor}"></div>
      <div class="card paper"><img src="${card}"></div>
      <svg class="arrow" viewBox="0 0 114 74" fill="none" stroke="#244dcc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 54Q67 80 103 14 M74 11L104 12L106 43"/></svg>
      <p class="note">${zh ? '保留底部的小方格' : 'Keep the bottom pattern'}</p>
    </body></html>`,
    )
    await savePanel(panel, 'make', lang, small)
  }
  await panel.close()
}

// Keep the GitHub ticket text, step count, colors and icons in sync with the app.
// Draw at double size, then downsample the transparent edge and punch holes once.
async function tickets(browser, base, lang) {
  const page = await browser.newPage({ offline: true })
  await page.goto(base + '#' + lang + '/outing')
  await page.waitForSelector('.outing .hero-actions')
  const frames = await page.evaluate(async () => {
    await document.fonts.ready
    const tickets = [...document.querySelectorAll('.lesson-tile')]
    const output = {}
    for (const [i, tile] of tickets.entries()) {
      const style = getComputedStyle(tile)
      const color = style.getPropertyValue('--shade').trim()
      const im = tile.querySelector('img')
      await im.decode()
      const surface = document.createElement('canvas')
      surface.width = 1200
      surface.height = 576
      const c = surface.getContext('2d')
      c.scale(2, 2)
      c.fillStyle = style.getPropertyValue('--tint').trim()
      c.beginPath()
      c.roundRect(8, 8, 584, 272, 38)
      c.fill()
      c.globalCompositeOperation = 'destination-out'
      for (const y of [8, 280]) {
        c.beginPath()
        c.arc(250, y, 14, 0, Math.PI * 2)
        c.fill()
      }
      c.globalCompositeOperation = 'source-over'
      c.setLineDash([8, 5])
      c.strokeStyle = color
      c.lineWidth = 4
      c.globalAlpha = 0.22
      c.beginPath()
      c.moveTo(250, 37)
      c.lineTo(250, 251)
      c.stroke()
      c.globalAlpha = 1
      c.setLineDash([])
      const q = im.naturalWidth / 2
      c.save()
      c.shadowColor = '#10264c23'
      c.shadowOffsetY = 8
      c.shadowBlur = 13
      c.drawImage(im, (i % 2) * q, Math.floor(i / 2) * q, q, q, 27, 40, 208, 208)
      c.restore()
      const title = tile.querySelector('strong').textContent
      const steps = tile.querySelector('.length').textContent.trim()
      const isZh = document.documentElement.lang.startsWith('zh')
      c.fillStyle = color
      c.textBaseline = 'middle'
      const family = 'CardRounded,CardSC,sans-serif'
      let size = isZh ? 61 : 59
      c.font = '710 ' + size + 'px ' + family
      while (c.measureText(title).width > 287 && size > 44) c.font = '710 ' + --size + 'px ' + family
      c.fillText(title, 286, isZh ? 111 : 113)
      c.globalAlpha = 0.88
      c.font = '610 44px ' + family
      c.fillText(steps, 286, 191)
      c.lineWidth = 5
      c.lineCap = 'round'
      c.lineJoin = 'round'
      const x = 316 + c.measureText(steps).width
      c.beginPath()
      c.moveTo(x, 179)
      c.lineTo(x + 12, 191)
      c.lineTo(x, 203)
      c.stroke()
      const small = document.createElement('canvas')
      small.width = 600
      small.height = 288
      const ctx = small.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(surface, 0, 0, 600, 288)
      output[tile.classList[1]] = small.toDataURL('image/webp', 0.94).split(',')[1]
    }
    return output
  })
  await page.close()
  for (const [topic, frame] of Object.entries(frames)) {
    await writeFile('media/post/' + topic + '-' + lang + '.webp', Buffer.from(frame, 'base64'))
  }
}

// Use real screens from the three lessons linked by the README cover. The
// numbers describe the order of lessons, not the tap count inside a lesson.
async function family(lang) {
  const zh = lang === 'zh'
  const app = await browser.newPage({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 900 },
    deviceScaleFactor: 2,
  })
  const frame = await browser.newPage({
    offline: true,
    deviceScaleFactor: 1.25,
    reducedMotion: 'reduce',
  })
  const image = async (path, type = 'image/webp') => data(await readFile('art/' + path), type)
  const room = await image('room.webp')
  const portrait = await image('room-small.webp')
  const envelope = await image('icon.svg', 'image/svg+xml')
  const word = await image('wordmark.svg', 'image/svg+xml')
  const photos = []
  for (const [topic, step, label] of [
    ['camera', 1, zh ? '拍照片' : 'Take a photo'],
    ['favorite', 2, zh ? '点收藏' : 'Favorite it'],
    ['photo', 3, zh ? '发照片' : 'Send it'],
  ]) {
    await app.goto(base + '#' + lang + '/' + topic)
    for (let n = 0; n < step; n++)
      await app
        .locator('.practice[data-topic="' + topic + '"][data-step="' + n + '"] .screen')
        .press('Enter')
    const phone = app.locator('.practice[data-topic="' + topic + '"][data-step="' + step + '"] .screen')
    await phone.locator('img').evaluate(im => im.decode())
    await app.evaluate(() => document.activeElement.blur())
    photos.push([data(await phone.screenshot({ animations: 'disabled' })), label])
  }
  for (const small of [false, true]) {
    await frame.setViewportSize(small ? { width: 880, height: 920 } : { width: 1440, height: 640 })
    await frame.setContent(`<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8">
   <style>
    @font-face{font-family:Round;src:url('${rounded}')}
    @font-face{font-family:Card;src:url('${sc}')}
    *{box-sizing:border-box}
    html,body{width:100%;height:100%;margin:0;overflow:hidden}
    body::before{content:'';position:absolute;inset:0;z-index:-1;background:#c9e4f9 url('${room}') right center / cover no-repeat;border-radius:42px}
    body{position:relative;isolation:isolate;color:#113469;
        font-family:Round,Card,"Noto Sans SC","Microsoft YaHei",sans-serif}
    main{position:absolute;inset:15px;border:2px dashed #fff9;border-radius:31px;pointer-events:none}
    .copy{position:absolute;left:82px;top:74px}
    .name{display:flex;align-items:center;gap:12px;font-size:39px;letter-spacing:-.02em}
    .name img{width:61px}
    .brand{display:block;width:344px;margin:27px 0 36px -4px}
    .en .name{font-size:56px;gap:12px;margin:63px 0 35px}
    .en .button{font-size:32px}
    .en .name img{width:69px}
    h1{font-size:${zh ? 45 : 43}px;font-weight:normal;letter-spacing:-.015em;line-height:1.34;margin:0}
    .button{margin-top:41px;display:inline-flex;align-items:center;gap:17px;background:#214dd2;color:white;border-radius:100px;padding:19px 38px 20px;
        font-size:${zh ? 37 : 36}px;box-shadow:0 5px 0 #123997,0 9px 18px #19449a38;line-height:1.28}
    .button svg{width:31px;fill:#ffdb5a}
    .phone{position:absolute;left:511px;top:52px;width:276px;border-radius:36px;padding:10px;transform:rotate(-5deg);
       background:linear-gradient(125deg,#122d56,#314b70 42%,#132f5a);box-shadow:0 0 0 2px #617793,0 4px 0 2px #0d2037,0 20px 32px #0e264440,0 2px 8px #1b366a33}
    #screen{display:block;width:100%;height:auto;border-radius:26px;background:#fff}
    .caption{position:absolute;left:514px;width:275px;top:502px;text-align:center}
    .caption span{display:inline-flex;align-items:center;gap:12px;justify-content:center;white-space:nowrap;line-height:1.1;font-size:${zh ? 36 : 32}px;background:white;padding:13px 26px 13px 16px;border-radius:48px;box-shadow:0 8px 21px #223d7533}
    i{font:normal 29px/46px Round;width:46px;height:46px;color:white;background:#2354d5;border-radius:50%}
    b{font-weight:normal}
    @media(max-width:900px){
     body::before{background-image:url('${portrait}');background-position:right bottom}
     .copy{left:0;top:51px;width:100%}
     .name{font-size:48px;position:absolute;left:468px;top:36px}
     .name img{width:67px}
     .brand{margin:0 0 0 72px;width:349px}
     .en .name{font-size:88px;position:static;margin:0;justify-content:center}
     .en .name img{width:110px}
     h1{margin-top:31px;text-align:center;font-size:${zh ? 49 : 42}px}
     br{display:none}
     .button,.en .button{position:absolute;right:57px;top:244px;font-size:${zh ? 41 : 36}px}
     .phone{left:74px;top:302px;width:300px}
     .caption{left:96px;width:301px;top:767px}
     .caption span{font-size:38px}
    }
   </style>
   <body class="${lang}"><main></main>
     <div class="copy"><div class="name"><img src="${envelope}" alt="">TapPostcard</div>
      ${zh ? '<img class="brand" src="' + word + '" alt="">' : ''}
      <h1>${zh ? '教家人用手机，<br>先在图上练一遍。' : 'Teach a phone task.<br> Practice on pictures.'}</h1>
      <div class="button"><svg viewBox="0 0 30 34"><path d="M2 5Q2 0 7 2L28 14Q32 17 28 20L7 32Q2 34 2 29Z"/></svg>${zh ? '试试家庭课单' : 'Try the photo plan'}</div>
     </div>
     <div class="phone"><img id="screen" alt=""></div>
     <div class="caption"><span><i></i><b></b></span></div>
   </body></html>`)
    const frames = []
    for (const [i, [src, label]] of photos.entries()) {
      await frame.evaluate(
        async ({ src, i, label }) => {
          document.querySelector('#screen').src = src
          document.querySelector('i').textContent = String(i + 1)
          document.querySelector('b').textContent = label
          await document.fonts.ready
          await Promise.all([...document.images].map(im => im.decode()))
        },
        { src, i, label },
      )
      frames.push(await frame.screenshot({ omitBackground: true }))
      if (i === 2) await savePanel(frame, 'cover', lang, small)
    }
    // Encode from memory, keeping 2.2 seconds per lesson and alpha at the corners.
    const movie = execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-c:v',
        'png',
        '-framerate',
        '5/11',
        '-i',
        'pipe:0',
        '-fps_mode',
        'passthrough',
        '-c:v',
        'libwebp_anim',
        '-pix_fmt',
        'bgra',
        '-quality',
        '88',
        '-compression_level',
        '5',
        '-loop',
        '0',
        '-f',
        'webp',
        'pipe:1',
      ],
      { input: Buffer.concat(frames), maxBuffer: 8 * 1024 * 1024, windowsHide: true },
    )
    if (movie.toString('latin1').match(/ANMF/g)?.length !== 3) throw Error('Check animated cover')
    await writeFile('media/post/together-' + lang + (small ? '-small' : '') + '.webp', movie)
  }
  await frame.close()
  await app.close()
}

async function workshop(lang) {
  const zh = lang === 'zh'
  const app = await browser.newPage({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 410, height: 864 },
    deviceScaleFactor: 2,
  })
  const frame = await browser.newPage({
    offline: true,
    deviceScaleFactor: 1.5,
    viewport: { width: 456, height: 152 },
  })
  const yarn = data(await readFile('art/workshop.webp'), 'image/webp')
  const tea = data(await readFile('art/teatime.webp'), 'image/webp')
  const grain = data(await readFile('art/grain.svg'), 'image/svg+xml')
  const baseStyle = `
    @font-face{font-family:Round;src:url('${rounded}')}
    @font-face{font-family:Card;src:url('${sc}')}
    *{box-sizing:border-box}
    html,body{width:100%;height:100%;margin:0;overflow:hidden}
    body{position:relative;color:#153254;font-family:Round,Card,"Noto Sans SC","Microsoft YaHei",sans-serif}
 `
  await app.goto(base + '#' + lang)
  const names = await app.locator('.activity strong').allTextContents()
  for (const [i, key] of ['gestures', 'safety', 'plan', 'teach'].entries()) {
    await frame.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${baseStyle}
    section{position:absolute;inset:8px;border-radius:41px;border:3px solid #d6e0ed;display:flex;align-items:center;color:#153560;
      background:#fffefa;font-size:${zh ? 51 : 42}px;letter-spacing:-.012em;white-space:nowrap;gap:8px;padding:0 27px 0 12px}
    span{flex:none;width:120px;height:120px;background:url('${yarn}') ${i % 2 === 0 ? '0' : '100%'} ${i < 2 ? '0' : '100%'} / 200% 200%}
    svg{flex:none;width:27px;margin-left:auto;stroke:#2752bb;fill:none;stroke-linejoin:round;stroke-linecap:round;stroke-width:5px}
   </style><body><section><span></span>${names[i]}<svg viewBox="0 0 32 48"><path d="M8 8 24 24 8 40"/></svg></section></body></html>`)
    await savePanel(frame, key, lang, false)
  }
  await app.goto(base + '#' + lang + '/safety')
  const scene = app.locator('.safety-exercise')
  await scene.waitFor()
  await app.evaluate(() => document.fonts.ready)
  const screen = data(await scene.screenshot({ animations: 'disabled' }))
  for (const small of [false, true]) {
    await frame.setViewportSize(small ? { width: 820, height: 830 } : { width: 1344, height: 595 })
    await frame.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${baseStyle}
   section{width:100%;height:100%;position:relative;background:#fff0cb;border-radius:42px;isolation:isolate;overflow:hidden}
   section:before{content:'';position:absolute;inset:0;opacity:.23;z-index:-1;background:url('${grain}')}
   section:after{content:'';position:absolute;inset:15px;border-radius:32px;border:2px dashed #c57a3159;z-index:-1}
   .family{width:516px;position:absolute;bottom:7px;left:62px}
   .frame{width:${zh ? 465 : 433}px;position:absolute;right:128px;top:50%;transform:translateY(-50%) rotate(2deg);background:#fcfbf7;
     padding:21px 21px 10px;border-radius:35px;box-shadow:0 15px 32px #72451333,0 2px 1px #ac864a36}
   .frame img{display:block;width:100%;border-radius:18px}
   h2,p{position:absolute;left:82px;margin:0;color:#50300c;font-weight:normal}
   h2{font-size:${zh ? 55 : 58}px;top:60px;line-height:1.2;letter-spacing:-.012em}
   p{display:flex;align-items:center;gap:16px;top:153px;background:#086454;color:#fff;font-size:36px;line-height:1.15;padding:20px 34px;border-radius:55px;box-shadow:0 5px 0 #084839}
   svg{width:39px;fill:none;stroke:#ffda75;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
   @media(max-width:900px){
     .family{width:385px;bottom:25px;left:9px}
     .frame{width:${zh ? 432 : 414}px;right:37px;top:495px;transform:translateY(-50%)}
     h2{top:53px;left:0;width:100%;text-align:center;font-size:56px}
     p{left:50%;transform:translateX(-50%);white-space:nowrap;top:148px;font-size:35px;padding:16px 30px}
   }
  </style><body><section>
    <img class="family" src="${tea}" alt="">
    <h2>${zh ? '快递地址错了？' : 'A text about a parcel?'}</h2>
    <p>${zh ? '试试防骗练习' : 'Try scam safety'}<svg viewBox="0 0 44 38"><path d="M4 19H40L25 4M40 19 25 34"/></svg></p>
    <div class="frame"><img src="${screen}" alt=""></div>
  </section></body></html>`)
    await savePanel(frame, 'reminders', lang, small)
  }
  await app.close()
  await frame.close()
}
try {
  for (const lang of ['zh', 'en']) {
    await workshop(lang)
    await family(lang)
    await tickets(browser, base, lang)
    await draw(lang)
    await features(lang)
  }
} finally {
  await browser.close()
}
