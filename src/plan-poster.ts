import { surface, box, label, image, INK, BLUE, rounded, frame } from './images.ts'
import { groupOf, slotOf, topics } from './model.ts'
import type { Lang } from './model.ts'
import { lines, drawBadge, paperTints, qrMatrix } from './postcard.ts'
import { titles, totals } from './lessons.ts'
import { patches } from './patches.ts'
import { planLink } from './plan.ts'
import type { Plan } from './plan.ts'
import mark from '../art/icon.svg'
import room from '../art/room.webp'

// This is a public invitation with one QR, distinct from the editable v1 card.
// Never print family answers, progress, timestamps or private screenshots.
export async function planPoster(ids: Plan, lang: Lang) {
  const zh = lang === 'zh'
  const url = planLink(ids, lang, location)
  const [logo, hero, daily, outing] = await Promise.all([
    image(mark),
    image(room),
    image(patches.daily),
    image(patches.outing),
  ])
  const c = surface(1080, 754 + ids.length * 166)
  c.fillStyle = '#fcfbf7'
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.save()
  rounded(c, 40, 40, 1000, 280, 44)
  c.clip()
  const w = (280 * hero.naturalWidth) / hero.naturalHeight
  // Extend the blank wall under the title without stretching either face.
  const split = Math.floor(hero.naturalWidth * 0.24)
  const wall = Math.ceil(1000 - w + (split * 280) / hero.naturalHeight)
  c.drawImage(hero, 0, 0, split, hero.naturalHeight, 40, 40, wall + 1, 280)
  c.drawImage(
    hero,
    split,
    0,
    hero.naturalWidth - split,
    hero.naturalHeight,
    40 + wall,
    40,
    1000 - wall,
    280,
  )
  c.restore()
  c.drawImage(logo, 90, 83, 60, 60)
  label(c, zh ? '放心点   TapPostcard' : 'TapPostcard', 164, 113, 36, INK, 700)
  label(c, zh ? '一起练手机' : 'Practice together', 88, 210, zh ? 78 : 61, INK, 740)
  let y = 350
  ids.forEach((id, i) => {
    box(c, 40, y, 1000, 146, 30, paperTints[topics.indexOf(id)]!)
    label(c, String(i + 1), 104, y + 73, 46, INK, 740, 'center')
    drawBadge(c, groupOf(id) === 'daily' ? daily : outing, slotOf(id), 163, y + 20, 106)
    lines(c, titles[id][zh ? 0 : 1], 305, y + 72, 510, 128, 49)
    label(c, totals[id] + (zh ? ' 步' : ' steps'), 976, y + 73, 36, '#40516d', 650, 'right')
    y += 166
  })
  c.setLineDash([11, 11])
  c.strokeStyle = '#aec0d8'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(40, y + 14)
  c.lineTo(1040, y + 14)
  c.stroke()
  const matrix = qrMatrix(url)
  const scale = Math.floor(306 / matrix.length)
  const pad = Math.floor((318 - matrix.length * scale) / 2)
  box(c, 708, y + 36, 318, 318, 24, 'white')
  c.fillStyle = INK
  for (let a = 0; a < matrix.length; a++)
    matrix[a]!.forEach((value, b) => {
      if (value) c.fillRect(708 + pad + b * scale, y + 36 + pad + a * scale, scale, scale)
    })
  label(c, zh ? '扫码打开这份课单' : 'Scan to open this plan', 58, y + 106, zh ? 55 : 49, BLUE, 720)
  label(
    c,
    zh ? '也可在「打开练习图」选此图。' : 'Or use “Open a card” on this image.',
    58,
    y + 191,
    zh ? 38 : 33,
    INK,
    600,
  )
  label(
    c,
    zh ? '首次访问网页版需要联网。' : 'First web visit needs internet.',
    58,
    y + 246,
    35,
    INK,
    500,
  )
  const host = new URL(url).host
  label(c, host, 58, y + 315, Math.max(15, Math.min(32, Math.floor(960 / host.length))), '#3c5273', 600)
  const out = frame(c)
  c.canvas.width = 0
  return out.src
}
