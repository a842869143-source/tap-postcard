import decode from 'qr/decode.js'
import { groups, publicLink, publicSite } from './model.ts'
import type { Lesson } from './model.ts'
import { parsePlan, planLimit } from './plan.ts'
import type { Plan } from './plan.ts'
import { fromFile, surface } from './images.ts'
import { readCard } from './postcard.ts'

// A family may only have one device. Read fixed regions of our two handouts
// offline. Never follow, display, persist or pass through text from a QR.
// Only known built-in lesson IDs can cross this boundary.
function readHandout(image: HTMLImageElement): Plan | undefined {
  const { naturalWidth: w, naturalHeight: h } = image
  if (w < 320 || w > 6000) return
  const rows = Math.round(((h * 1080) / w - 754) / 166)
  const height = 754 + rows * 166
  const poster = rows > 0 && rows <= planLimit && Math.abs(h - (height * w) / 1080) <= 2
  const sheet = Math.abs(h - (2036 * w) / 1440) <= 2
  if (!poster && !sheet) return
  function code(x: number, y: number, side: number) {
    const sx = w / (poster ? 1080 : 1440)
    const sy = h / (poster ? height : 2036)
    const c = surface(side, side, true)
    try {
      c.drawImage(image, x * sx, y * sy, side * sx, side * sy, 0, 0, side, side)
      return decode(c.getImageData(0, 0, side, side))
    } finally {
      c.canvas.width = 0
    }
  }
  const first = poster ? code(708, height - 368, 318) : code(169, 655, 430)
  for (const lang of ['zh', 'en'] as const) {
    const roots = new Set([publicSite + '#' + lang + '/', publicLink('', lang, location) + '/'])
    for (const prefix of roots) {
      if (poster) {
        const start = prefix + 'plan/'
        if (!first.startsWith(start)) continue
        const ids = parsePlan(first.slice(start.length))
        if (ids?.length === rows) return ids
      } else {
        for (const ids of [groups.daily, groups.outing]) {
          if (first !== prefix + ids[0]) continue
          if (
            ids.every(
              (id, i) =>
                !i || code(169 + (i % 2) * 670, 655 + Math.floor(i / 2) * 603, 430) === prefix + id,
            )
          )
            return ids
        }
      }
    }
  }
}

// A valid v1 practice card has priority, even if a screenshot contains a QR.
export async function openPicture(file: File): Promise<Lesson | { plan: Plan }> {
  const img = await fromFile(file)
  try {
    return readCard(img)
  } catch (error) {
    const plan = readHandout(img)
    if (plan) return { plan }
    throw error
  }
}
