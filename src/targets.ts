import { hit } from './model.ts'
import type { Lesson, Point, Size } from './model.ts'

// In the simulated screens, the text below a button is part of the button.
// In imported pictures the only known target is the creator's marked spot.
export function accepts(lesson: Lesson, index: number, p: Point, size: Size) {
  const step = lesson.steps[index]!
  const x = p.x * 360,
    y = p.y * 622
  const inside = (l: number, t: number, r: number, b: number) => x >= l && y >= t && x <= r && y <= b
  if (lesson.topic === 'photo' || lesson.topic === 'call') {
    if (index === 0 && inside(261, 551, 303, 600)) return false // separate smile button
    if (index === 1 && y >= 435 && y <= 570) return lesson.topic === 'photo' ? x <= 119 : x >= 242
    if (index === 2) {
      if (lesson.topic === 'photo' && inside(4, 147, 357, 383)) return inside(122, 147, 237, 264)
      if (lesson.topic === 'call' && inside(0, 365, 360, 449)) return true
    }
  }
  if (lesson.topic === 'type' && index < 2) {
    const top = index === 0 ? 264 : 192
    if (inside(14, top, 346, top + 72)) return true
    if (inside(14, 120, 346, 408)) return false
  }
  if (lesson.topic === 'type' && index === 2 && inside(243, 375, 339, 466)) return true
  if (lesson.topic === 'alarm' && index === 1 && inside(128, 305, 233, 377)) return true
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
      return ['语音通话只能听声音。再找找视频。', 'Audio has no picture. Look for video.']
  }
  return null
}
