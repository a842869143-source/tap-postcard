import { useLayoutEffect, useState } from 'preact/hooks'
import { Download, Printer, Share2, BookOpen } from 'lucide-preact'
import { surface, box, label, image, INK, BLUE, rounded } from './images.ts'
import { titles, totals } from './lessons.ts'
import { groups, topics, publicLink } from './model.ts'
import { Collection } from './collection.tsx'
import type { CollectionProps } from './collection.tsx'
import type { Lang, Topic, Group } from './model.ts'
import { qrMatrix, drawBadge, paperTints } from './postcard.ts'
import { Back, useWords } from './ui.tsx'
import portrait from '../art/family.webp'
import park from '../art/park.webp'
import { patches } from './patches.ts'
import { Badge } from './artwork.tsx'
import icon from '../art/icon.svg'

// The printed PDF links and the four painted tickets share one coordinate system.
const ticket = (i: number) => ({
  x: 62 + (i % 2) * 670,
  y: 564 + Math.floor(i / 2) * 603,
  w: 645,
  h: 578,
})
const sheetSize = { w: 1440, h: 2036 }

async function renderSheet(lang: Lang, group: Group) {
  const zh = lang === 'zh'
  const c = surface(sheetSize.w, sheetSize.h)
  const [hero, sprite] = await Promise.all([
    image(group === 'outing' ? park : portrait),
    image(patches[group]),
  ])
  c.drawImage(await image(icon), 72, 64, 74, 74)
  label(c, zh ? '放心点   TapPostcard' : 'TapPostcard', 164, 100, 43, INK, 750)
  if (group === 'outing') {
    c.save()
    rounded(c, 60, 171, 1320, 348, 46)
    c.clip()
    const ratio = hero.naturalWidth / 1320
    c.drawImage(hero, 0, hero.naturalHeight * 0.248, hero.naturalWidth, 348 * ratio, 60, 171, 1320, 348)
    c.restore()
  } else {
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
  }
  label(
    c,
    group === 'outing' ? (zh ? '出门练' : 'Going out') : zh ? '在家练' : 'At home',
    1350,
    100,
    42,
    group === 'outing' ? '#11684c' : BLUE,
    700,
    'right',
  )
  label(c, zh ? '手机练习单' : 'Practice together', 110, 258, zh ? 78 : 71, INK, 750)
  label(c, zh ? '纸上扫码，PDF 里点卡片。' : 'Scan here or tap in the PDF.', 110, 368, 43, INK, 600)
  label(
    c,
    zh ? '都在图片上练，点错也没关系。' : 'Just pictures. It’s safe to try.',
    110,
    439,
    43,
    BLUE,
    700,
  )
  for (const [i, id] of groups[group].entries()) {
    const { x, y, w, h } = ticket(i)
    box(c, x, y, w, h, 36, paperTints[topics.indexOf(id)]!)
    const center = x + 322
    const iconSize = 74
    const title = titles[id][zh ? 0 : 1]
    label(c, title, center + 42, y + 59, 46, INK, 700, 'center')
    drawBadge(c, sprite, i, center - 47 - c.measureText(title).width / 2, y + 22, iconSize)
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
  group,
  choose,
  book,
}: CollectionProps & {
  lang: Lang
  home: () => void
  start: (id: Topic) => void
  book: () => void
}) {
  const t = useWords()
  const [src, set] = useState(''),
    [err, message] = useState(false)
  useLayoutEffect(() => {
    let current = true
    set('')
    message(false)
    renderSheet(lang, group)
      .then(url => {
        if (current) set(url)
      })
      .catch(() => {
        if (current) message(true)
      })
    return () => {
      current = false
    }
  }, [lang, group])
  async function share() {
    try {
      const url = new URL(publicLink('', lang, location))
      url.hash = lang + '/sheet' + (group === 'outing' ? '/outing' : '')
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
        <Collection group={group} choose={choose} />
        <button class="btn soft full open-book" onClick={book}>
          <BookOpen />
          {t('查看四页步骤图', 'View four step guides')}
        </button>
        {src && (
          <>
            <a
              class="btn primary full"
              download={'TapPostcard-' + lang + (group === 'outing' ? '-outing' : '') + '.png'}
              href={src}
            >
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
          {groups[group].map(id => (
            <button class="text-btn" key={id} onClick={() => start(id)}>
              <Badge id={id} />
              {titles[id][lang === 'zh' ? 0 : 1]}
            </button>
          ))}
        </div>
      </div>
      {src && (
        <div class="paper-board">
          <img
            alt={t(
              '四个二维码和四项练习，等效入口在旁边',
              'Four practice codes, with equivalent buttons beside the sheet',
            )}
            class="paper-image"
            width={sheetSize.w}
            height={sheetSize.h}
            src={src}
          />
          {groups[group].map((id, i) => {
            const { x, y, w, h } = ticket(i)
            return (
              <a
                class="paper-target"
                key={id}
                href={publicLink(id, lang, location)}
                aria-label={titles[id][lang === 'zh' ? 0 : 1]}
                style={{
                  left: (x * 100) / sheetSize.w + '%',
                  top: (y * 100) / sheetSize.h + '%',
                  width: (w * 100) / sheetSize.w + '%',
                  height: (h * 100) / sheetSize.h + '%',
                }}
                onClick={e => {
                  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  start(id)
                }}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}
