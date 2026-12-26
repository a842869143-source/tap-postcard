import { useEffect, useState } from 'preact/hooks'
import { Download, Printer, Share2 } from 'lucide-preact'
import { surface, box, label, image, INK, BLUE } from './images.ts'
import { titles, totals } from './lessons.ts'
import { topics, publicLink } from './model.ts'
import type { Lang, Topic } from './model.ts'
import { qrMatrix, drawBadge, paperTints } from './postcard.ts'
import { Back, useWords } from './ui.tsx'
import portrait from '../art/family.webp'
import patchwork from '../art/patches.webp'
import { Badge } from './artwork.tsx'
import icon from '../art/icon.svg'

async function renderSheet(lang: Lang) {
  const zh = lang === 'zh'
  const c = surface(1440, 2036)
  const [hero, patches] = await Promise.all([image(portrait), image(patchwork)])
  c.drawImage(await image(icon), 72, 64, 74, 74)
  label(c, zh ? '放心点   TapPostcard' : 'TapPostcard', 164, 100, 43, INK, 750)
  box(c, 60, 171, 1320, 348, 46, '#e5efff')
  c.drawImage(hero, 874, 192, 393, 327)
  c.strokeStyle = '#7596cc'
  c.lineWidth = 3.5
  c.setLineDash([10, 14])
  c.lineCap = 'round'
  c.stroke(
    new Path2D(
      'M719 337 C797 324 806 245 765 255 C730 267 778 310 824 304 C842 248 799 247 796 276 Q789 316 886 354',
    ),
  )
  c.setLineDash([])
  label(c, zh ? '手机练习单' : 'Practice together', 110, 258, zh ? 78 : 71, INK, 750)
  label(
    c,
    zh ? '选一件想学的事，扫码跟着点。' : 'Pick a task and scan its code.',
    110,
    368,
    43,
    INK,
    600,
  )
  label(
    c,
    zh ? '都在图片上练，点错也没关系。' : 'Just pictures. It’s safe to try.',
    110,
    439,
    43,
    BLUE,
    700,
  )
  for (const [i, id] of topics.entries()) {
    const x = 62 + (i % 2) * 670,
      y = 564 + Math.floor(i / 2) * 603
    box(c, x, y, 645, 578, 36, paperTints[i]!)
    const center = x + 322
    const iconSize = 74
    const title = titles[id][zh ? 0 : 1]
    label(c, title, center + 42, y + 59, 46, INK, 700, 'center')
    drawBadge(c, patches, i, center - 47 - c.measureText(title).width / 2, y + 22, iconSize)
    const m = qrMatrix(publicLink(id, lang, location))
    const r = Math.floor(408 / m.length)
    const ox = center - Math.round((m.length * r) / 2),
      oy = y + 306 - Math.round((m.length * r) / 2)
    box(c, center - 205, y + 101, 410, 410, 20, 'white')
    c.fillStyle = '#101d39'
    for (let a = 0; a < m.length; a++)
      m[a]!.forEach((on, b) => {
        if (on) c.fillRect(ox + b * r, oy + a * r, r, r)
      })
    label(c, totals[id] + (zh ? ' 步' : ' steps'), center, y + 539, 34, '#394e70', 600, 'center')
  }
  label(
    c,
    zh
      ? '请和熟悉的人核对网址。练习不用登录，也不用付款。'
      : 'Check the address with someone you trust. No sign-in or payment.',
    720,
    1835,
    zh ? 39 : 34,
    INK,
    650,
    'center',
  )
  label(
    c,
    zh
      ? '打开后，点圈里的位置。练完关掉提示，自己再来一次。'
      : 'Tap the circles. Then try again with the circles off.',
    720,
    1902,
    36,
    INK,
    500,
    'center',
  )
  const host = publicLink('', lang, location).split('#')[0]!
  label(c, host, 720, 1978, Math.min(36, Math.floor(1770 / host.length)), BLUE, 650, 'center')
  const src = c.canvas.toDataURL('image/png')
  c.canvas.width = 0
  return src
}

export function Sheet({
  lang,
  home,
  start,
}: {
  lang: Lang
  home: () => void
  start: (id: Topic) => void
}) {
  const t = useWords()
  const [src, set] = useState(''),
    [err, message] = useState(false)
  useEffect(() => {
    let current = true
    set('')
    message(false)
    renderSheet(lang)
      .then(url => {
        if (current) set(url)
      })
      .catch(() => {
        if (current) message(true)
      })
    return () => {
      current = false
    }
  }, [lang])
  async function share() {
    try {
      const url = new URL(publicLink('', lang, location))
      url.hash = lang + '/sheet'
      await navigator.share({ url: url.href, title: t('手机练习单', 'Phone practice sheet') })
    } catch {
      /* The user may dismiss the system sheet. Saving remains available. */
    }
  }
  return (
    <section class="handout">
      <div class="paper-copy">
        <Back action={home} />
        <h1>{t('一页手机练习单', 'Phone practice sheet')}</h1>
        <p>
          {t(
            '给家里人留一张，也可以带去社区课堂。每个码打开一项练习，第一次打开需要联网。',
            'Keep a copy at home or take it to a community class. Each code opens a task. The first visit needs internet.',
          )}
        </p>
        {src && (
          <>
            <a class="btn primary full" download={'TapPostcard-' + lang + '.png'} href={src}>
              <Download />
              {t('保存练习单', 'Save sheet')}
            </a>
            <button class="btn outline full" onClick={() => window.print()}>
              <Printer />
              {t('打印一张 A4', 'Print A4')}
            </button>
            {typeof navigator.share === 'function' && (
              <button class="btn soft full" onClick={share}>
                <Share2 />
                {t('分享练习单链接', 'Share sheet link')}
              </button>
            )}
          </>
        )}
        {err && (
          <p role="alert">
            {t(
              '这台设备无法生成练习单。可以直接选下面的练习。',
              'This device cannot make the sheet. Try the links below.',
            )}
          </p>
        )}
        <h2>{t('也可以直接点开', 'Or open a task here')}</h2>
        <div class="paper-links">
          {topics.map(id => (
            <button class="text-btn" key={id} onClick={() => start(id)}>
              <Badge id={id} />
              {titles[id][lang === 'zh' ? 0 : 1]}
            </button>
          ))}
        </div>
      </div>
      {src && (
        <img
          alt={t(
            '四个二维码和四项练习，等效入口在旁边',
            'Four practice codes, with equivalent buttons beside the sheet',
          )}
          class="paper-image"
          width="1440"
          height="2036"
          src={src}
        />
      )}
    </section>
  )
}
