import { useRef, useState } from 'preact/hooks'
import {
  ArrowRight,
  ChevronRight,
  FileImage,
  ImagePlus,
  Play,
  Plus,
  Share2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-preact'
import { demo, titles, totals } from './lessons.ts'
import { topics } from './model.ts'
import type { Lesson, Topic, Lang } from './model.ts'
import { makeCard, openCard } from './postcard.ts'
import { Back, useWords } from './ui.tsx'
import hello from '../art/hello.svg'

type Actions = {
  start: (id: Topic) => void
  create: () => void
  read: () => void
  share: (id: Topic) => void
  lang: Lang
  hasDraft: boolean
}

export function Badge({ id }: { id: Topic }) {
  return (
    <svg class={'badge ' + id} viewBox="0 0 84 80" fill="none" aria-hidden="true">
      {id === 'photo' ? (
        <>
          <rect
            x="19"
            y="8"
            width="55"
            height="58"
            rx="10"
            fill="#ffbb35"
            transform="rotate(11 46 37)"
          />
          <g transform="rotate(-9 35 45)">
            <rect
              x="7"
              y="16"
              width="59"
              height="56"
              rx="10"
              fill="white"
              stroke="#254f9e"
              stroke-width="3.5"
            />
            <rect x="14" y="23" width="45" height="38" rx="4" fill="#acd8ff" />
            <circle cx="47" cy="33" r="6" fill="#fffbea" />
            <path d="M14 49 27 34l21 27H18q-4 0-4-4Z" fill="#3b70d9" />
            <path d="m32 61 15-19 12 11v4q0 4-4 4" fill="#289872" />
          </g>
        </>
      ) : id === 'call' ? (
        <>
          <path d="m56 34 17-10q5-3 5 3v29q0 6-5 3L56 49Z" fill="#176b57" />
          <rect x="6" y="17" width="53" height="48" rx="13" fill="#26a47d" />
          <path d="M33 54C-1 33 28 21 33 34 42 20 65 36 33 54" fill="white" />
          <path d="m60 13 4-7m4 13 9-5" stroke="#e69c1e" stroke-width="4" stroke-linecap="round" />
        </>
      ) : id === 'type' ? (
        <>
          <rect
            x="6"
            y="10"
            width="68"
            height="58"
            rx="13"
            fill="#ffe1a2"
            transform="rotate(-5 40 39)"
          />
          <path
            d="m13 54 9-23 9 23m-15-7h12m11 6 13-34 14 34M43 43h19"
            stroke="#a3431d"
            stroke-width="5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path d="M72 8v12m-6-6h12" stroke="#ec7138" stroke-width="4" stroke-linecap="round" />
        </>
      ) : (
        <>
          <g stroke="#453d86" stroke-width="5" stroke-linecap="round">
            <path d="m24 62-6 9m41-9 6 9" />
          </g>
          <path d="M8 32Q0 7 27 9L8 32Zm68 0Q85 7 57 9l19 23Z" fill="#8466d8" />
          <circle cx="42" cy="42" r="29" fill="#9775ea" />
          <circle cx="42" cy="42" r="22.5" fill="white" />
          <path d="M42 28v14l10 6" stroke="#413986" stroke-width="4" stroke-linecap="round" />
        </>
      )}
    </svg>
  )
}

export function Home({ start, read, create, share, lang, hasDraft }: Actions) {
  const t = useWords()
  return (
    <>
      <section class="hello">
        <div class="hello-copy">
          <h1>{t('点错也没关系', 'It’s safe to try.')}</h1>
          <p>
            {lang === 'zh' ? (
              <>
                <span>先在图上练一遍。</span>
                <span>不会真的发消息、</span>
                <span>打电话或改设置。</span>
              </>
            ) : (
              'Practice on pictures. No real calls, messages or settings changes.'
            )}
          </p>
        </div>
        <img class="hello-art" src={hello} alt="" width="540" height="344" />
        <div class="hero-actions">
          <button class="btn primary" onClick={() => start('photo')}>
            <Play fill="currentColor" />
            {t('试试发照片', 'Try sending a photo')}
          </button>
          <button class="btn white" onClick={read}>
            <FileImage />
            {t('打开练习图', 'Open a card')}
          </button>
        </div>
      </section>
      <section class="collection" aria-labelledby="lessons">
        <div class="section-line">
          <h2 id="lessons">{t('日常练习', 'Everyday practice')}</h2>
          <button class="icon-text blue" onClick={create}>
            <Plus />
            {hasDraft ? t('继续制作', 'Resume draft') : t('做一张练习图', 'Make a card')}
          </button>
        </div>
        <div class="lesson-row">
          {topics.map(id => (
            <div key={id} class={'lesson-tile ' + id}>
              <button class="tile-start" onClick={() => start(id)}>
                <Badge id={id} />
                <strong>{titles[id][lang === 'zh' ? 0 : 1]}</strong>
                <span>
                  {totals[id]} {t('步', 'steps')}
                  <ChevronRight />
                </span>
              </button>
              <button
                class="round tile-share"
                onClick={() => share(id)}
                aria-label={t('分享', 'Share ') + titles[id][lang === 'zh' ? 0 : 1]}
              >
                <Share2 />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section class="make-banner">
        <div class="make-icon">
          <ImagePlus />
        </div>
        <div>
          <h2>{t('用自己的截图，教家人点哪里', 'Teach someone using your own screenshots')}</h2>
          <p>
            {t(
              '圈出每一步，发张能看也能练的图。',
              'Mark each tap and send a picture they can read and practice on.',
            )}
          </p>
        </div>
        <button class="btn outline" onClick={create}>
          {hasDraft ? t('继续制作', 'Resume draft') : t('开始制作', 'Make a card')}
          <ArrowRight />
        </button>
      </section>
    </>
  )
}

export function Reader({
  home,
  start,
  lang,
}: {
  home: () => void
  start: (lesson: Lesson) => void
  lang: Lang
}) {
  const t = useWords()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [drag, dragging] = useState(false)
  async function pick(file: File | undefined) {
    if (!file || busy) return
    setError('')
    setBusy(true)
    try {
      start(await openCard(file))
    } catch {
      setError(
        t(
          '没有读出完整的练习图。请选带有底部点阵的整张图，或让家人再发一次原图。',
          'Could not read this card. Pick the whole picture with the strip at the bottom, or ask for the original.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  async function tryCard() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const blob = await makeCard(demo('photo', lang))
      start(await openCard(new File([blob], 'Example.png', { type: 'image/png' })))
    } catch {
      setError(
        t('示例图加载失败。请回到首页选择练习。', 'Could not read the sample. Try a home page task.'),
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section class="narrow">
      <Back action={home} />
      <div class="panel reader">
        <div class="import-art">
          <FileImage size={48} />
          <Upload size={29} />
        </div>
        <h1>{t('打开练习图', 'Open a card')}</h1>
        <p>
          {t(
            '先保存家人发来的整张练习图，再从相册里选它。',
            'Save the full TapPostcard picture from someone you trust, then choose it here.',
          )}
        </p>
        <input
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp"
          ref={input}
          onChange={e => {
            void pick(e.currentTarget.files?.[0])
            e.currentTarget.value = ''
          }}
        />
        <button
          class={'btn primary full ' + (drag ? 'drag' : '')}
          disabled={busy}
          onDragOver={e => {
            e.preventDefault()
            dragging(true)
          }}
          onDragLeave={() => dragging(false)}
          onDrop={e => {
            e.preventDefault()
            dragging(false)
            void pick(e.dataTransfer?.files[0])
          }}
          onClick={() => input.current?.click()}
        >
          <FileImage />
          {busy ? t('正在读取…', 'Reading…') : t('选择练习图', 'Choose a picture')}
        </button>
        <button class="text-btn" disabled={busy} onClick={tryCard}>
          {t('没有收到图？试开一张示例', 'No picture? Try a sample card')}
        </button>
        {error && (
          <p role="alert" class="warning">
            <X />
            {error}
          </p>
        )}
        <p class="small safe">
          <ShieldCheck />
          {t('只在本机读取，不上传图片。', 'Opened on this device. No upload.')}
        </p>
      </div>
    </section>
  )
}
