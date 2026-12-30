// A day out, from the forecast to getting a picture into Favorites.
// These are drawn scenes only. Even the viewfinder is a small canvas drawing.
import { BLUE, INK, box, label, rounded } from './images.ts'
import type { Brush } from './images.ts'
import type { Outing } from './model.ts'
import { disc, flower, gallery, green, line, status, top, W, H } from './phone-art.ts'
import type { AddStep } from './phone-art.ts'

const gray = '#465a71'
const white = '#ffffff'
const gold = '#ffbf2e'

function weatherIcon(c: Brush, x: number, y: number, rainy = false) {
  if (!rainy) disc(c, x + 9, y - 9, 14, gold)
  const color = rainy ? '#4f779a' : white
  disc(c, x - 5, y - 1, 12, color)
  disc(c, x - 15, y + 4, 8, color)
  disc(c, x + 6, y + 4, 8, color)
  box(c, x - 15, y, 22, 12, 0, color)
  if (rainy) for (const dx of [-13, -3, 7]) line(c, [x + dx, y + 17, x + dx - 3, y + 24], BLUE, 3)
}

function busIcon(c: Brush, x: number, y: number, color: string) {
  box(c, x - 18, y - 20, 36, 39, 7, white)
  for (const dx of [-11, 11]) {
    box(c, x + dx - 3, y + 14, 6, 9, 3, white)
    disc(c, x + dx, y + 11, 3, color)
  }
  box(c, x - 14, y - 13, 28, 16, 3, color)
}

function launcher(c: Brush, zh: boolean) {
  status(c, false)
  box(c, 0, 35, W, H - 35, 0, '#deefff')
  c.save()
  rounded(c, 0, 35, W, H - 35, 0)
  c.clip()
  disc(c, 338, 657, 268, '#a8d9cb')
  disc(c, 18, 663, 217, '#83b7ad')
  disc(c, 317, 97, 31, '#ffd360')
  for (const [x, y] of [
    [24, 490],
    [325, 465],
    [279, 554],
    [58, 556],
  ] as const) {
    line(c, [x, y, x - 4, y + 80], green, 3)
    flower(c, x, y, 17, white)
  }
  c.restore()
  label(c, '09:41', 180, 103, 51, INK, 700, 'center')
  label(c, zh ? '4 月 18 日   星期六' : 'Saturday, April 18', 180, 153, 17, gray, 600, 'center')
  box(c, 42, 205, 276, 319, 36, '#ffffffed')
  const apps = zh ? ['天气', '公交', '相机', '相册'] : ['Weather', 'Bus', 'Camera', 'Photos']
  apps.forEach((text, i) => {
    const x = i % 2 ? 245 : 115
    const y = i < 2 ? 270 : 413
    const color = ['#2994d6', green, INK, '#fff1e4'][i]!
    box(c, x - 37, y - 37, 74, 74, 21, color)
    if (i === 0) weatherIcon(c, x, y)
    else if (i === 1) busIcon(c, x, y, color)
    else if (i === 2) {
      box(c, x - 23, y - 13, 46, 31, 7, white)
      box(c, x - 10, y - 19, 20, 9, 4, white)
      disc(c, x, y + 2, 12, INK)
      disc(c, x, y + 2, 8, '#a4ddff')
      disc(c, x + 16, y - 7, 2, '#e75a46')
    } else {
      c.save()
      c.translate(x, y)
      const colors = [
        '#c43352',
        '#e14527',
        '#f69b0c',
        '#eeb211',
        '#31a16c',
        '#28aab7',
        '#335ad3',
        '#8158c5',
      ]
      for (const hue of colors) {
        box(c, -7, -28, 14, 23, 7, hue)
        c.rotate(Math.PI / 4)
      }
      c.restore()
    }
    label(c, text, x, y + 64, 19, INK, 650, 'center')
  })
}

function forecast(c: Brush, zh: boolean, tomorrow = false) {
  const sky = '#d7efff'
  box(c, 0, 0, W, H, 0, sky)
  top(c, zh ? '花园市天气' : 'Garden City')
  if (!tomorrow) {
    label(c, zh ? '今天   晴间多云' : 'Today · Partly cloudy', 180, 139, 21, INK, 600, 'center')
    label(c, '22°', 117, 219, 76, INK, 600, 'center')
    c.save()
    c.translate(254, 220)
    c.scale(2.35, 2.35)
    weatherIcon(c, 0, 0)
    c.restore()
    label(c, zh ? '三天预报' : '3-day forecast', 21, 302, 19, gray, 650)
    ;(zh ? ['今天', '明天', '后天'] : ['Today', 'Tomorrow', 'Monday']).forEach((day, i) => {
      const x = 70 + i * 110
      box(c, x - 51, 336, 102, 174, 17, white)
      label(c, day, x, 368, 17, INK, 700, 'center')
      box(c, x - 25, 392, 50, 50, 18, i === 1 ? '#e2eeff' : '#88cbf6')
      weatherIcon(c, x + 3, 414, i === 1)
      label(c, ['22°/13°', '18°/12°', '23°/15°'][i]!, x, 479, 18, INK, 600, 'center')
    })
  } else {
    label(c, zh ? '明天   4 月 19 日' : 'Tomorrow, April 19', 180, 144, 24, INK, 700, 'center')
    label(c, '18° / 12°', 180, 207, 41, INK, 700, 'center')
    ;(zh ? ['上午', '下午', '晚上'] : ['Morning', 'Afternoon', 'Evening']).forEach((time, i) => {
      const y = 306 + i * 97
      box(c, 16, y - 42, 328, 84, 17, white)
      label(c, time, 35, y, 19, INK, 650)
      box(c, 147, y - 25, 50, 50, 16, i === 1 ? '#e2eeff' : '#88cbf6')
      weatherIcon(c, 175, y - 2, i === 1)
      label(
        c,
        i === 1 ? (zh ? '有雨' : 'Rain') : zh ? '多云' : 'Cloudy',
        268,
        y,
        19,
        i === 1 ? BLUE : gray,
        600,
        'center',
      )
    })
  }
}

function transit(c: Brush, zh: boolean, stage: number) {
  box(c, 0, 0, W, H, 0, '#ebf5f2')
  top(c, stage === 1 ? (zh ? '公交到站' : 'Bus arrivals') : zh ? '12 路公交' : 'Bus 12')
  const stop = zh ? '书店站' : 'Bookshop'
  const park = zh ? '公园' : 'Park'
  const depot = zh ? '火车站' : 'Station'
  const direction = (dest: string) => (zh ? '开往' + dest : 'To ' + dest)
  if (stage === 1) {
    box(c, 16, 116, 328, 108, 22, green)
    busIcon(c, 58, 169, green)
    label(c, zh ? '上车站点' : 'Board at', 103, 147, 16, white, 500)
    label(c, stop, 103, 187, 25, white, 700)
    label(c, zh ? '经过本站的公交' : 'Buses here', 24, 266, 19, gray)
    ;[8, 12, 26].forEach((num, i) => {
      const y = 335 + i * 94
      box(c, 16, y - 40, 328, 80, 17, white)
      label(c, zh ? num + ' 路' : 'Bus ' + num, 35, y, 21, INK, 700)
      label(c, (zh ? ['医院', '公园', '图书馆'] : ['Hospital', 'Park', 'Library'])[i]!, 184, y, 18, gray)
      line(c, [308, y - 7, 315, y, 308, y + 7], green, 2.7)
    })
    return
  }
  label(c, zh ? '上车站点  ·  ' + stop : 'Board at ' + stop, 180, 142, 21, INK, 700, 'center')
  label(c, zh ? '选择乘车方向' : 'Choose a direction', 24, 205, 18, gray)
  ;[depot, park].forEach((name, i) => {
    const x = 99 + 162 * i
    const on = i === 1 && stage === 3
    box(c, x - 76, 233, 152, 66, 16, on ? green : white)
    label(c, direction(name), x, 266, 18, on ? white : INK, 650, 'center')
  })
  box(c, 17, 331, 326, 229, 22, white)
  label(c, stage === 2 ? (zh ? '线路站点' : 'Route') : zh ? '下一班车' : 'Next bus', 35, 367, 18, gray)
  line(c, [57, 429, 301, 429], green, 5)
  ;[depot, stop, park].forEach((name, i) => {
    const x = 57 + 122 * i
    disc(c, x, 429, 11, green)
    disc(c, x, 429, 6, white)
    label(c, name, x, 464, 17, INK, 650, 'center')
  })
  if (stage === 3) {
    box(c, 35, 491, 290, 51, 14, '#daf3e8')
    label(
      c,
      zh ? '还有 2 站  ·  查看详情' : '2 stops away · Details',
      180,
      516,
      18,
      green,
      700,
      'center',
    )
  }
}

function camera(c: Brush, zh: boolean, taken: boolean) {
  box(c, 0, 0, W, H, 0, '#182338')
  line(c, [22, 29, 38, 45], white, 2.7)
  line(c, [22, 45, 38, 29], white, 2.7)
  label(c, zh ? '相机' : 'Camera', 180, 37, 19, white, 600, 'center')
  gallery(c, 0, 72, 360, 1)
  for (const [i, text] of (zh ? ['视频', '照片', '人像'] : ['Video', 'Photo', 'Portrait']).entries()) {
    label(c, text, 180 + (i - 1) * 109, 463, 17, i === 1 ? gold : white, 600, 'center')
  }
  disc(c, 180, 541, 38, white)
  disc(c, 180, 541, 34, INK)
  disc(c, 180, 541, 31, white)
  box(c, 27, 508, 66, 66, 10, white)
  gallery(c, 30, 511, 60, taken ? 1 : 0)
  disc(c, 301, 542, 29, '#35435d')
  for (const sign of [1, -1]) {
    c.save()
    c.translate(301, 542)
    c.scale(sign, sign)
    c.strokeStyle = white
    c.lineWidth = 2.5
    c.beginPath()
    c.arc(0, 0, 12, -2.98, -0.35)
    c.stroke()
    line(c, [12, -11, 12, -3, 5, -5], white, 2.5)
    c.restore()
  }
}

function favorites(c: Brush, zh: boolean, stage: number) {
  top(c, stage === 1 ? (zh ? '相册' : 'Photos') : zh ? '今天' : 'Today')
  if (stage === 1) {
    label(c, zh ? '最近照片' : 'Recent', 18, 128, 20, INK, 700)
    for (let i = 0; i < 6; i++) gallery(c, 7 + (i % 3) * 117, 156 + Math.floor(i / 3) * 117, 112, i)
    label(c, zh ? '更多相册' : 'Albums', 18, 433, 20, INK, 700)
    box(c, 14, 467, 332, 84, 16, '#fceef1')
    label(c, zh ? '我的收藏' : 'Favorites', 38, 508, 19, '#983552', 650)
    line(c, [311, 501, 318, 508, 311, 515], '#983552', 3)
    return
  }
  gallery(c, 0, 105, 360, 1)
  const saved = stage === 3
  box(c, 20, 489, 320, 73, 17, saved ? '#ffedf2' : '#f1f4fb')
  c.save()
  c.translate(saved ? 84 : 113, 526)
  const heart = new Path2D('M0 14C-5 10 -23 -4 -12 -13 Q-5 -17 0 -10 Q5 -17 12 -13 C23 -4 5 10 0 14Z')
  c.strokeStyle = c.fillStyle = '#bc274d'
  c.lineWidth = 2.8
  c.stroke(heart)
  if (saved) c.fill(heart)
  c.restore()
  label(
    c,
    saved ? (zh ? '查看我的收藏' : 'View favorites') : zh ? '收藏' : 'Favorite',
    saved ? 114 : 143,
    526,
    20,
    '#982541',
    650,
  )
}

export function addOuting(topic: Outing, zh: boolean, add: AddStep) {
  const desktop = (c: Brush) => launcher(c, zh)
  switch (topic) {
    case 'weather':
      add('点桌面上的「天气」', 'Tap Weather on the home screen.', 115, 270, desktop)
      add('点「明天」看预报', 'Tap Tomorrow for the forecast.', 180, 366, c => forecast(c, zh))
      add('点「下午」看雨天预报', 'Find the rain. Tap Afternoon.', 81, 403, c => forecast(c, zh, true))
      break
    case 'bus':
      add('点桌面上的「公交」', 'Tap Bus on the home screen.', 245, 270, desktop)
      add('在书店站选「12 路」', 'At Bookshop, choose Bus 12.', 68, 429, c => transit(c, zh, 1))
      add('选「开往公园」', 'Choose To Park for the right direction.', 261, 266, c => transit(c, zh, 2))
      add('点「还有 2 站」看详情', 'Tap 2 stops away for details.', 180, 516, c => transit(c, zh, 3))
      break
    case 'camera':
      add('点桌面上的「相机」', 'Tap Camera on the home screen.', 115, 413, desktop)
      add('点下方的白色圆钮拍照', 'Tap the white circle to take a photo.', 180, 541, c =>
        camera(c, zh, false),
      )
      add('点左下角的小图看照片', 'Tap the small photo at the bottom left.', 60, 541, c =>
        camera(c, zh, true),
      )
      break
    case 'favorite':
      add('点桌面上的「相册」', 'Tap Photos on the home screen.', 245, 413, desktop)
      add('打开向日葵的照片', 'Open the sunflower photo.', 180, 211, c => favorites(c, zh, 1))
      add('点下方的爱心收藏照片', 'Tap the heart to save a favorite.', 113, 526, c =>
        favorites(c, zh, 2),
      )
      add('点「查看我的收藏」', 'Tap View favorites.', 180, 526, c => favorites(c, zh, 3))
  }
}
