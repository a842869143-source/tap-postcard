import { isTopic } from './model.ts'
import type { Lesson, Step, Topic } from './model.ts'
import { planLimit } from './plan.ts'

// The regular captions sometimes give away the location. Ask about the
// learner's goal first and keep the exact original instruction for the reveal.
const questions: Record<Topic, [string, string][]> = {
  photo: [
    ['想给小林发照片，先点哪里？', 'Where would you start to send Alex a photo?'],
    ['照片已经拍好了，去哪里找？', 'Where can you find a photo you took earlier?'],
    ['哪一张是向日葵？', 'Which photo shows a sunflower?'],
    ['选好了，怎样发给小林？', 'How would you send this photo to Alex?'],
  ],
  call: [
    ['想和小林视频聊天，先点哪里？', 'Where would you start a video call with Alex?'],
    ['想看到对方，选哪一个？', 'Which option lets you see each other?'],
    ['怎样接通视频？', 'Which button starts the video call?'],
  ],
  type: [
    ['想把字调大，先选哪一项？', 'Where would you start to make text bigger?'],
    ['想调字的大小，点哪里？', 'Which setting changes the size of the text?'],
    ['选哪一个，字会最大？', 'Which option makes the text biggest?'],
    ['字够大了，怎样确定？', 'How do you keep this text size?'],
  ],
  alarm: [
    ['想添一个新闹钟，点哪里？', 'Where would you add a new alarm?'],
    ['早上七点起床，选哪个时间？', 'Which time is seven in the morning?'],
    ['时间选好了，还要点哪里？', 'The time is set. What do you tap next?'],
  ],
  weather: [
    ['想知道出门要不要带伞，先点哪里？', 'Where can you check if you need an umbrella?'],
    ['明天去公园，看哪一天？', 'You’re going to the park tomorrow. Which day do you tap?'],
    ['哪个时段会下雨？', 'When will it rain?'],
  ],
  bus: [
    ['想看看车到哪儿了，先点哪里？', 'Where would you check when the bus is due?'],
    ['从书店去公园，坐几路车？', 'Which bus goes from Bookshop to Park?'],
    ['去公园，该选哪个方向？', 'Which direction takes you to the park?'],
    ['车还要几站才到，在哪里看？', 'Where can you see how many stops away the bus is?'],
  ],
  camera: [
    ['想拍一张花的照片，先点哪里？', 'Where would you start to take a photo?'],
    ['花已经对准了，怎样拍下来？', 'The flower is in focus. How do you take the photo?'],
    ['想看刚拍的照片，点哪里？', 'Where can you see the photo you just took?'],
  ],
  favorite: [
    ['想找拍过的照片，先点哪里？', 'Where can you find the photos you took?'],
    ['哪一张是向日葵？', 'Which photo shows a sunflower?'],
    ['想把这张照片收藏起来，点哪里？', 'How can you mark this photo as a favorite?'],
    ['收藏好了，在哪里找回来？', 'Where can you see your saved favorites?'],
  ],
}

type Slide = { topic: Topic; n: number; step: Step; question: string }

// Keep slide order independent of practice bookmarks. Never project a
// private card or build a QR for a different set from the one being taught.
export function classDeck(lessons: readonly Lesson[]) {
  const first = lessons[0]
  if (!first || lessons.length > planLimit) return null
  const ids: Topic[] = []
  const starts: number[] = []
  const slides: Slide[] = []
  for (const { topic, steps, lang } of lessons) {
    if (!topic || !isTopic(topic) || ids.includes(topic) || lang !== first.lang) return null
    if (steps.length !== questions[topic].length) return null
    ids.push(topic)
    starts.push(slides.length)
    steps.forEach((step, n) => {
      const question = questions[topic][n]![lang === 'zh' ? 0 : 1]
      slides.push({ topic, n, step, question })
    })
  }
  return { ids, starts, slides, lang: first.lang }
}
