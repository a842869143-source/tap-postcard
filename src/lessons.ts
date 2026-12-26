// All screens are deliberately fictional. They contain no real account, system
// controls or platform UI assets. CSS-size coordinates below are doubled on export.
import { BLUE, INK, FONT, box, frame, label, surface, rounded } from './images.ts'
import type { Brush } from './images.ts'
import type { Lang, Lesson, Topic } from './model.ts'

const W = 360,
  H = 622
const gray = '#52617c',
  tint = '#edf2fb',
  green = '#117654'

export const titles: Record<Topic, [string, string]> = {
  photo: ['发一张照片', 'Send a photo'],
  call: ['打视频电话', 'Make a video call'],
  type: ['放大手机字体', 'Make text bigger'],
  alarm: ['设个闹钟', 'Set an alarm'],
}
export const totals: Record<Topic, number> = { photo: 4, call: 3, type: 4, alarm: 3 }

function disc(c: Brush, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function line(c: Brush, points: number[], color: string, width = 2) {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  c.stroke()
}

function status(c: Brush) {
  box(c, 0, 0, W, 90, 0, 'white')
  label(c, '09:41', 19, 19, 14)
  for (let i = 0; i < 4; i++) box(c, 279 + i * 5, 22 - i * 2.8, 3.5, 3 + i * 2.8, 1, INK)
  box(c, 308, 13, 27, 13, 3, INK)
  box(c, 310, 15, 23, 9, 1, 'white')
  box(c, 312, 17, 18, 5, 1, INK)
  box(c, 336, 17, 2, 5, 1, INK)
  line(c, [28, 52, 18, 62, 28, 72], INK, 2.6)
}

function top(c: Brush, title: string, action?: string) {
  status(c)
  label(c, title, 180, 62, 20, INK, 700, 'center')
  if (action) label(c, action, 334, 62, 18, BLUE, 700, 'right')
  else for (const x of [307, 315, 323]) disc(c, x, 62, 2.4, INK)
  box(c, 0, 89, W, 1, 0, '#dbe2ec')
}

function avatar(c: Brush, x: number, y: number, me = false) {
  const cx = x + 21
  box(c, x, y, 42, 42, 13, me ? '#fbe1a5' : '#c9e4ff')
  box(c, cx - 12, y + 28, 24, 12, 6, me ? '#208963' : BLUE)
  disc(c, cx, y + 19, 12, '#ffc493')
  disc(c, cx - 4, y + 19, 1.4, INK)
  disc(c, cx + 4, y + 19, 1.4, INK)
  c.fillStyle = me ? '#52617c' : INK
  c.beginPath()
  c.arc(cx, y + 18, 13, Math.PI, 2 * Math.PI)
  c.quadraticCurveTo(cx - 2, y + 17, cx, y + 10)
  c.quadraticCurveTo(cx - 4, y + 16, cx - 13, y + 19)
  c.fill()
  line(c, [cx - 3, y + 24, cx, y + 25, cx + 3, y + 24], INK, 1)
}

function flower(c: Brush, x: number, y: number, r: number, color: string) {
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
function gallery(c: Brush, x: number, y: number, size: number, i: number) {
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

function chat(c: Brush, zh: boolean, menu: boolean, calling = false) {
  box(c, 0, 0, W, H, 0, '#edf1f6')
  top(c, zh ? '小林' : 'Alex')
  const script = calling
    ? zh
      ? ['今天过得怎么样？', '在家看书呢', '方便视频吗？', '好呀，我打给你']
      : ['How was your day?', 'Just reading.', 'Free for a video call?', 'I’ll call you!']
    : zh
      ? ['去公园了吗？', '去了，向日葵开了！', '拍了照片吗？', '拍了，发给你看看']
      : ['Did you go to the park?', 'Yes, the flowers are out!', 'Any pictures?', 'I’ll send you one.']
  label(c, zh ? '上午 9:38' : '9:38 AM', 180, 117, 14, gray, 500, 'center')
  const visible = menu ? script.slice(2) : script
  visible.forEach((text, i) => {
    const me = i % 2 === 1
    const y = 145 + i * 70
    c.font = '500 17px ' + FONT
    const w = Math.ceil(c.measureText(text).width) + 27
    avatar(c, me ? 304 : 14, y, me)
    const left = me ? 292 - w : 68
    const color = me ? '#b8edcf' : 'white'
    box(c, left, y, w, 44, 13, color)
    c.fillStyle = color
    const x = me ? left + w - 1 : left + 1
    c.beginPath()
    c.moveTo(x, y + 14)
    c.lineTo(x + (me ? 7 : -7), y + 20)
    c.lineTo(x, y + 26)
    c.fill()
    label(c, text, left + 13, y + 22, 17, INK, 500)
  })
  const y = menu ? 345 : 540
  box(c, 0, y, W, H - y, 0, '#fafbff')
  disc(c, 26, y + 36, 16, INK)
  disc(c, 26, y + 36, 14, '#fff')
  for (const [a, b] of [
    [20, 5],
    [24, 9],
    [28, 15],
    [32, 8],
  ] as const)
    line(c, [a, y + 36 - b / 2, a, y + 36 + b / 2], INK)
  box(c, 54, y + 13, 204, 46, 10, '#fff')
  disc(c, 284, y + 36, 15, INK)
  disc(c, 284, y + 36, 13, '#fff')
  disc(c, 279, y + 34, 1.7, INK)
  disc(c, 289, y + 34, 1.7, INK)
  line(c, [279, y + 40, 284, y + 43, 289, y + 40], INK, 1.5)
  disc(c, 330, y + 36, 17, INK)
  disc(c, 330, y + 36, 15, 'white')
  line(c, [321, y + 36, 339, y + 36], INK)
  line(c, [330, y + 27, 330, y + 45], INK)
  if (!menu) return
  box(c, 0, y + 72, W, 1, 0, '#d0d8e4')
  const names = zh ? ['相册', '拍照', '视频通话'] : ['Album', 'Camera', 'Video call']
  for (const [i, name] of names.entries()) {
    const x = 66 + 114 * i
    box(c, x - 34, 449, 68, 68, 19, ['#e1ebff', '#e9ebf1', '#d6f6e8'][i]!)
    label(c, name, x, 543, 17, INK, 600, 'center')
    if (i === 0) {
      box(c, x - 20, 466, 40, 34, 6, BLUE)
      disc(c, x + 8, 475, 5, 'white')
      line(c, [x - 14, 493, x - 5, 483, x + 3, 491, x + 9, 487, x + 15, 493], 'white', 3)
    } else if (i === 1) {
      box(c, x - 20, 469, 40, 29, 6, INK)
      box(c, x - 9, 465, 18, 9, 3, INK)
      disc(c, x, 483, 10, 'white')
      disc(c, x, 483, 7, INK)
    } else {
      box(c, x - 22, 468, 30, 30, 6, green)
      c.fillStyle = green
      c.beginPath()
      c.moveTo(x + 11, 477)
      c.lineTo(x + 23, 470)
      c.lineTo(x + 23, 496)
      c.lineTo(x + 11, 489)
      c.fill()
    }
  }
}

function album(c: Brush, zh: boolean, selected: boolean) {
  top(c, zh ? '最近照片' : 'Recent', selected ? (zh ? '发送' : 'Send') : ' ')
  label(c, zh ? '今天' : 'Today', 16, 119, 18, gray)
  for (let i = 0; i < 6; i++) {
    const x = 5 + (i % 3) * 118,
      y = 148 + Math.floor(i / 3) * 118
    gallery(c, x, y, 114, i)
    const on = selected && i === 1
    disc(c, x + 95, y + 19, 13, '#fff')
    disc(c, x + 95, y + 19, 11, on ? BLUE : '#77859c')
    if (on) line(c, [x + 89, y + 19, x + 94, y + 24, x + 101, y + 15], 'white', 2.5)
  }
  box(c, 0, 539, W, 83, 0, tint)
  label(
    c,
    zh ? (selected ? '已选 1 张' : '请选一张照片') : selected ? '1 photo selected' : 'Choose a photo',
    18,
    579,
    17,
    gray,
  )
  if (selected) gallery(c, 279, 553, 50, 1)
}

function video(c: Brush, zh: boolean) {
  chat(c, zh, true, true)
  box(c, 0, 0, W, H, 0, '#0d194766')
  box(c, 0, 365, W, 270, 23, 'white')
  const labels = zh ? ['发起视频', '只打语音', '取消'] : ['Start video', 'Audio only', 'Cancel']
  labels.forEach((s, i) => {
    label(c, s, 180, 411 + i * 78, 21, i === 0 ? green : INK, 600, 'center')
    box(c, 15, 449 + i * 78, 330, 1, 0, '#d7deeb')
  })
}

// The row icon, label and chevron all belong to one selectable setting.
const systemIcons = {
  wifi: 'M-10 -4 Q0 -13 10 -4 M-6 0 Q0 -6 6 0 M-3 4 Q0 1 3 4 M0 7h.1',
  sound: 'M-10 -3H-6L-1 -8V8L-6 3H-10Z M3 -4Q7 0 3 4 M7 -7Q13 0 7 7',
  sun: 'M0 -5 A5 5 0 1 1 -.01 -5 M0 -10v1.8 M0 10v-1.8 M10 0h-1.8 M-10 0h1.8 M7 -7l-1.2 1.2 M-7 7l1.2 -1.2 M-7 -7l1.2 1.2 M7 7l-1.2 -1.2',
  bell: 'M-8 5Q-6 3 -6 -2A6 6 0 0 1 6 -2Q6 3 8 5Z M-2 8Q0 10 2 8 M0 -8v-1',
  scene: 'M-9 6V-6Q-9 -8 -7 -8H7Q9 -8 9 -6V6Q9 8 7 8H-7Q-9 8 -9 6Z M-8 4L-3 -1 2 4 5 1 9 4 M4 -4H4.1',
  access: 'M-8 -4Q0 -2 8 -4 M0 -3V2 M-4 9L0 2 4 9 M0 -7A1.25 1.25 0 1 1 .01 -7',
  text: 'M-9 6l4 -10 4 10 M-7 2h4 M-1 6l5 -14 5 14 M1 1h6',
  colors: 'M0 -9A9 9 0 1 0 0 9Q3 9 2 5T6 2Q10 3 9 -2T0 -9 M-5 1h.2 M-2 -4h.2 M4 -4h.2',
  lock: 'M-7 -2H7V9H-7Z M-4 -2V-5A4 4 0 1 1 4 -5V-2 M0 2V5',
}
function settingIcon(c: Brush, key: keyof typeof systemIcons, y: number, color: string) {
  c.save()
  c.translate(46, y)
  box(c, -17, -17, 34, 34, 10, color)
  c.lineWidth = 2.1
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = 'white'
  c.stroke(new Path2D(systemIcons[key]))
  c.restore()
}

function settings(c: Brush, zh: boolean, i: number) {
  box(c, 0, 0, W, H, 0, '#f0f3f8')
  const names = zh ? ['设置', '显示与亮度', '字体大小'] : ['Settings', 'Display', 'Text size']
  top(c, names[Math.min(i, 2)]!, i === 3 ? (zh ? '完成' : 'Done') : undefined)
  if (i < 2) {
    const list =
      i === 0
        ? zh
          ? ['无线网络', '声音与振动', '显示与亮度', '通知', '桌面与壁纸', '辅助功能']
          : ['Wi-Fi', 'Sound', 'Display', 'Notifications', 'Wallpaper', 'Accessibility']
        : zh
          ? ['屏幕亮度', '字体大小', '屏幕色彩', '自动锁定']
          : ['Brightness', 'Text size', 'Colors', 'Auto-lock']
    box(c, 14, 120, 332, list.length * 72, 18, 'white')
    list.forEach((s, k) => {
      const y = 156 + k * 72
      const keys =
        i === 0
          ? (['wifi', 'sound', 'sun', 'bell', 'scene', 'access'] as const)
          : (['sun', 'text', 'colors', 'lock'] as const)
      const colors =
        i === 0
          ? ['#347ae3', '#e25661', '#ed8529', '#7f60c8', BLUE, green]
          : ['#ec8a29', BLUE, '#9e52bc', '#47708e']
      settingIcon(c, keys[k]!, y, colors[k]!)
      label(c, s, 84, y, 20, INK, 500)
      line(c, [316, y - 6, 322, y, 316, y + 6], gray)
      if (k !== list.length - 1) box(c, 78, y + 36, 249, 1, 0, tint)
    })
  } else {
    box(c, 14, 127, 332, 192, 20, 'white')
    label(c, zh ? '预览' : 'Preview', 36, 163, 16, gray)
    label(c, zh ? '今天天气真好' : 'A lovely day', 180, 233, i === 3 ? 36 : 22, INK, 600, 'center')
    const opts = zh ? ['小', '标准', '大'] : ['S', 'M', 'L']
    opts.forEach((s, k) => {
      const x = 69 + k * 111,
        on = k === (i === 2 ? 1 : 2)
      box(c, x - 45, 378, 90, 86, 15, on ? BLUE : 'white')
      label(c, s, x, 421, 17 + k * 7, on ? 'white' : INK, 600, 'center')
    })
  }
}

function alarm(c: Brush, zh: boolean, i: number) {
  top(
    c,
    i === 0 ? (zh ? '闹钟' : 'Alarms') : zh ? '添加闹钟' : 'New alarm',
    i === 0 ? ' ' : zh ? '保存' : 'Save',
  )
  if (i === 0) {
    label(c, '+', 316, 60, 42, BLUE, 500, 'center')
    for (let j = 0; j < 2; j++) {
      const y = 115 + 136 * j
      box(c, 14, y, 332, 116, 19, '#f3f6fa')
      label(c, j ? '13:30' : '06:30', 35, y + 44, 37, INK, 700)
      label(c, zh ? '每天' : 'Every day', 36, y + 87, 15, gray)
      box(c, 265, y + 39, 56, 32, 16, '#8d9db3')
      disc(c, 281, y + 55, 13, 'white')
    }
  } else {
    label(c, i === 2 ? '07:00' : '06:00', 180, 188, 55, INK, 700, 'center')
    label(c, zh ? '常用时间' : 'Quick times', 22, 272, 18, gray)
    ;['06:00', '07:00', '08:00'].forEach((s, k) => {
      const x = 69 + k * 111,
        on = k === i - 1
      box(c, x - 49, 308, 98, 66, 15, on ? BLUE : tint)
      label(c, s, x, 341, 21, on ? 'white' : INK, 600, 'center')
    })
    box(c, 15, 414, 330, 66, 15, tint)
    label(c, zh ? '重复' : 'Repeat', 33, 447, 18)
    label(c, zh ? '仅一次' : 'Once', 316, 447, 18, gray, 500, 'right')
  }
}

export function demo(topic: Topic, lang: Lang): Lesson {
  const zh = lang === 'zh'
  const lesson: Lesson = { lang, topic, title: titles[topic][zh ? 0 : 1], steps: [] }
  function add(text: string, english: string, x: number, y: number, paint: (c: Brush) => void) {
    const c = surface(W * 2, H * 2)
    c.scale(2, 2)
    paint(c)
    box(c, 126, H - 11, 108, 4, 2, '#778195')
    lesson.steps.push({ ...frame(c), point: { x: x / W, y: y / H }, text: zh ? text : english })
    c.canvas.width = 0
  }
  if (topic === 'call' || topic === 'photo') {
    add('点聊天框右边的「＋」', 'Tap the + beside the message box.', 330, 576, c =>
      chat(c, zh, false, topic === 'call'),
    )
    if (topic === 'photo') {
      add('点「相册」', 'Tap Album.', 66, 488, c => chat(c, zh, true))
      add('选中向日葵的照片', 'Choose the sunflower photo.', 182, 201, c => album(c, zh, false))
      add('点右上角的「发送」', 'Tap Send at the top right.', 315, 62, c => album(c, zh, true))
    } else {
      add('点「视频通话」', 'Tap Video call.', 294, 488, c => chat(c, zh, true, true))
      add('点「发起视频」', 'Tap Start video.', 180, 410, c => video(c, zh))
    }
  } else if (topic === 'type') {
    add('点「显示与亮度」', 'Tap Display.', 46, 300, c => settings(c, zh, 0))
    add('点「字体大小」', 'Tap Text size.', 46, 228, c => settings(c, zh, 1))
    add('点右边的「大」', 'Choose L for large.', 291, 421, c => settings(c, zh, 2))
    add('点右上角的「完成」', 'Tap Done at the top right.', 315, 62, c => settings(c, zh, 3))
  } else {
    add('点右上角的「＋」', 'Tap the + at the top right.', 316, 60, c => alarm(c, zh, 0))
    add('选择早上「07:00」', 'Choose 07:00.', 180, 341, c => alarm(c, zh, 1))
    add('点右上角的「保存」', 'Tap Save at the top right.', 315, 62, c => alarm(c, zh, 2))
  }
  return lesson
}
