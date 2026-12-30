// Small original canvas drawings rendered at twice the simulated screen size.
import { BLUE, INK, box, label, rounded } from './images.ts'
import type { Brush } from './images.ts'
export const W = 360,
  H = 622
export const green = '#117654'
export type AddStep = (
  text: string,
  english: string,
  x: number,
  y: number,
  paint: (c: Brush) => void,
) => void

export function disc(c: Brush, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

export function line(c: Brush, points: number[], color: string, width = 2) {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  c.stroke()
}

export function status(c: Brush, back = true) {
  box(c, 0, 0, W, 90, 0, 'white')
  label(c, '09:41', 19, 19, 14)
  for (let i = 0; i < 4; i++) box(c, 279 + i * 5, 22 - i * 2.8, 3.5, 3 + i * 2.8, 1, INK)
  box(c, 308, 13, 27, 13, 3, INK)
  box(c, 310, 15, 23, 9, 1, 'white')
  box(c, 312, 17, 18, 5, 1, INK)
  box(c, 336, 17, 2, 5, 1, INK)
  if (back) line(c, [28, 52, 18, 62, 28, 72], INK, 2.6)
}

export function top(c: Brush, title: string, action?: string) {
  status(c)
  label(c, title, 180, 62, 20, INK, 700, 'center')
  if (action) label(c, action, 334, 62, 18, BLUE, 700, 'right')
  else for (const x of [307, 315, 323]) disc(c, x, 62, 2.4, INK)
  box(c, 0, 89, W, 1, 0, '#dbe2ec')
}

export function flower(c: Brush, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6)
    c.fillStyle = color
    c.beginPath()
    c.ellipse(0, -r * 0.62, r * 0.25, r * 0.47, 0, 0, Math.PI * 2)
    c.fill()
  }
  disc(c, 0, 0, r * 0.47, '#87471c')
  disc(c, -r * 0.12, -r * 0.12, r * 0.16, '#b3692a')
  c.restore()
}

// Small original album printed into the photo lesson and the exported card.
export function gallery(c: Brush, x: number, y: number, size: number, i: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 100, size / 100)
  c.beginPath()
  rounded(c, 0, 0, 100, 100, 6)
  c.clip()
  box(c, 0, 0, 100, 100, 0, ['#c0deff', '#86cbf7', '#ffc69d', '#f5dca1', '#bce3dc', '#ddd6f9'][i]!)
  if (i === 1) {
    line(c, [50, 100, 52, 40], green, 6)
    c.fillStyle = green
    for (const [a, b, d] of [
      [34, 78, 0.5],
      [67, 87, -0.5],
    ] as const) {
      c.beginPath()
      c.ellipse(a, b, 18, 8, d, 0, Math.PI * 2)
      c.fill()
    }
    flower(c, 52, 41, 33, '#ffce17')
  } else if (i === 3) {
    disc(c, 50, 56, 40, '#fff')
    disc(c, 50, 56, 33, '#e2edf8')
    for (const [a, b] of [
      [32, 54],
      [50, 40],
      [52, 69],
      [70, 48],
    ] as const) {
      disc(c, a, b, 13, '#e55227')
      line(c, [a, b - 10, a + 4, b - 17], green, 3)
    }
  } else {
    disc(c, i % 2 ? 33 : 74, 30, 16, i === 2 ? '#ff7033' : '#fffce4')
    disc(c, 21, 122, 76, ['#799fdd', '', '#bb707b', '', '#4e9983', '#9186c4'][i]!)
    disc(c, 94, 118, 67, ['#31755c', '', '#593f73', '', '#456853', '#7967bd'][i]!)
    if (i === 0 || i === 4) {
      box(c, 0, 80, 100, 20, 0, '#3383bb')
      line(c, [14, 88, 33, 88], 'white')
      line(c, [54, 94, 69, 94], '#a3d9ff')
    }
    if (i === 5) for (const a of [20, 40, 65, 85]) flower(c, a, 65 + (a % 15), 10, '#ffdaef')
  }
  c.restore()
}
