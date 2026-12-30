import { hit, groupOf, slotOf } from './model.ts'
import type { Lesson, Point, Size } from './model.ts'

// In the simulated screens, the text below a button is part of the button.
// In imported pictures the only known target is the creator's marked spot.
export function accepts(lesson: Lesson, index: number, p: Point, size: Size) {
  const step = lesson.steps[index]!
  // Each framed control is a valid target even when zoomed well beyond
  // the standard 86px touch allowance. Cues never include adjacent controls.
  if (
    step.cue &&
    Math.abs(p.x - step.point.x) <= step.cue.w / 2 &&
    Math.abs(p.y - step.point.y) <= step.cue.h / 2
  )
    return true
  const x = p.x * 360,
    y = p.y * 622
  const inside = (l: number, t: number, r: number, b: number) => x >= l && y >= t && x <= r && y <= b
  if (lesson.topic === 'photo' || lesson.topic === 'call') {
    if (index === 0 && inside(261, 551, 303, 600)) return false // separate smile button
    if (index === 1 && y >= 435 && y <= 570) return lesson.topic === 'photo' ? x <= 119 : x >= 242
    if (index === 2) {
      if (lesson.topic === 'photo' && inside(4, 147, 357, 383)) return inside(122, 147, 237, 264)
      if (lesson.topic === 'call' && y >= 365) return y < 449
    }
  }
  if (lesson.topic === 'type' && index < 2) {
    const top = index === 0 ? 264 : 192
    if (inside(14, top, 346, top + 72)) return true
    if (inside(14, 120, 346, 408)) return false
  }
  // Explicit neighboring controls win over the generous touch area.
  // In landscape a 56px hit box can otherwise span several choices.
  if (lesson.topic === 'type' && index === 2 && inside(20, 374, 340, 468)) return x >= 243
  if (lesson.topic === 'alarm' && index === 1 && inside(17, 305, 343, 377)) return x >= 128 && x <= 233
  const topic = lesson.topic
  if (topic && groupOf(topic) === 'outing') {
    if (index === 0 && inside(42, 205, 318, 524)) {
      const slot = slotOf(topic)
      // The text below each icon is a second way to open it.
      return (x < 180 ? 0 : 1) + (y < 358 ? 0 : 2) === slot
    }
    if (topic === 'weather') {
      if (index === 1 && inside(15, 332, 345, 514)) return x >= 125 && x < 235
      if (index === 2 && inside(13, 259, 347, 547)) return y >= 355 && y < 452
    }
    if (topic === 'bus') {
      if (index === 1 && inside(16, 289, 344, 570)) return y >= 382 && y < 476
      if (index === 2 && inside(19, 229, 341, 303)) return x >= 180
      if (index === 3 && inside(32, 486, 328, 548)) return true
      if (index === 3 && inside(20, 326, 340, 482)) return false
    }
    if (topic === 'camera' && index > 0 && inside(18, 493, 342, 588)) {
      return index === 1 ? x >= 129 && x <= 230 : x < 108
    }
    if (topic === 'favorite') {
      if (index === 1 && inside(5, 154, 355, 389)) return x >= 122 && x <= 238 && y < 271
      if (index >= 2 && inside(16, 484, 344, 567)) return true
    }
  }
  return hit(p, step.point, size)
}

export function wrongSpot(lesson: Lesson, index: number, p: Point) {
  const x = p.x * 360,
    y = p.y * 622
  if (lesson.topic === 'photo' || lesson.topic === 'call') {
    if (index === 0 && x >= 260 && x < 304 && y > 550 && y < 600)
      return ['这里是表情。再试试旁边的加号。', 'That opens emoji. Try the + beside it.']
    if (index === 1 && x > 124 && x < 237 && y >= 435 && y <= 570)
      return lesson.topic === 'photo'
        ? ['这是拍新照片。请从相册选。', 'This takes a new photo. Try Album.']
        : ['这里是拍照。试试视频通话。', 'This takes a photo. Try Video call.']
    if (index === 2 && lesson.topic === 'call' && y >= 449 && y <= 527)
      return ['语音通话只能听声音。视频在上面一行。', 'Audio has no picture. Video is one row up.']
  }
  if (lesson.topic === 'type' && index === 2 && y >= 375 && y < 466 && x < 243)
    return ['试试最右边的「大」。', 'Try L on the far right.']
  if (lesson.topic === 'alarm' && index === 1 && y >= 305 && y < 377)
    return ['早上 7 点在中间。', '07:00 is in the middle.']
  if (lesson.topic === 'weather') {
    if (index === 1 && y > 332 && y < 514) return ['明天在中间。', 'Tomorrow is in the middle.']
    if (index === 2 && y > 259 && y < 547)
      return ['找有雨滴的那一行。', 'Look for the row with raindrops.']
  }
  if (lesson.topic === 'bus') {
    if (index === 1 && y >= 289 && y < 570)
      return ['这趟车不到公园。找中间的 12 路。', 'Try Bus 12 in the middle for the park.']
    if (index === 2 && y > 229 && y < 303 && x < 180)
      return ['方向反了。选右边的公园。', 'Other direction. The park is on the right.']
  }
  if (lesson.topic === 'camera' && index === 1 && y >= 490 && x < 108)
    return ['左边是上一张照片。中间的白圆钮才是快门。', 'That is the last photo. Try the white circle.']
  if (lesson.topic === 'camera' && index === 2 && y >= 490 && x > 129 && x < 230)
    return ['已经拍好了，点左边的小图查看。', 'Photo taken. Try the thumbnail on the left.']
  if (lesson.topic === 'favorite' && index === 1 && y >= 154 && y <= 390)
    return ['向日葵在第一排中间。', 'Try the middle of the top row.']
  return null
}
