// Render the bilingual GitHub feature panel from a real offline session.
// The example is fictional. No user profile, network or clipboard is used.
import { chromium } from 'playwright'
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
const garden = data(await readFile('art/garden.webp'), 'image/webp')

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
      'media/post/review-' + lang + (small ? '-small' : '') + '.webp',
      Buffer.from(webp, 'base64'),
    )
  }
  await panel.close()
}
try {
  for (const lang of ['zh', 'en']) await draw(lang)
} finally {
  await browser.close()
}
