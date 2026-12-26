import { useRef, useState } from 'preact/hooks'
import {
  ArrowRight,
  Check,
  ChevronRight,
  FileImage,
  FolderOpen,
  Play,
  Printer,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-preact'
import { demo, titles, totals } from './lessons.ts'
import { topics } from './model.ts'
import type { Lesson, Topic, Lang } from './model.ts'
import { makeCard, openCard } from './postcard.ts'
import { Back, useWords } from './ui.tsx'
import { Badge, Family, Stationery } from './artwork.tsx'

type Actions = {
  start: (id: Topic) => void
  create: () => void
  read: () => void
  sheet: () => void
  share: (id: Topic) => void
  lang: Lang
  hasDraft: boolean
  completed: readonly Topic[]
}

export function Home({ start, read, create, sheet, share, lang, hasDraft, completed }: Actions) {
  const t = useWords()
  return (
    <>
      <section class="hello">
        <Family />
        <div class="hello-copy">
          <h1>{t('点错也没关系', 'It’s safe to try.')}</h1>
          <p>
            {lang === 'zh' ? (
              <>
                <span>先在图片上练一遍。</span>
                <span>不会真的发消息、</span>
                <span>打电话或改设置。</span>
              </>
            ) : (
              <>
                Practice on pictures. <span>No real calls, messages or changes to your phone.</span>
              </>
            )}
          </p>
        </div>
        <div class="hero-actions">
          <button class="btn primary" onClick={() => start('photo')}>
            <Play fill="currentColor" />
            {t('试试发照片', 'Try a photo')}
          </button>
          <button class="btn white" onClick={read}>
            <FolderOpen />
            {t('打开练习图', 'Open a card')}
          </button>
        </div>
      </section>
      <section class="collection" aria-labelledby="lessons">
        <div class="collection-head">
          <h2 id="lessons">{t('日常练习', 'Everyday practice')}</h2>
          <button class="icon-text" onClick={sheet}>
            <Printer />
            {t('打印练习单', 'Practice sheet')}
          </button>
        </div>
        <div class="lesson-row">
          {topics.map(id => {
            const title = titles[id][lang === 'zh' ? 0 : 1]
            return (
              <div key={id} class={'lesson-tile ' + id}>
                <button class="tile-start" onClick={() => start(id)}>
                  <Badge id={id} />
                  <span class="tile-label">
                    <strong>{title}</strong>
                    <span class="length">
                      {totals[id]} {t('步', 'steps')}
                      {completed.includes(id) && (
                        <span class="seal">
                          <Check />
                          {t('已练过', 'Done')}
                        </span>
                      )}
                    </span>
                  </span>
                  <span class="tile-arrow">
                    <ChevronRight />
                  </span>
                </button>
                <button
                  class="round tile-share"
                  onClick={() => share(id)}
                  aria-label={t('分享', 'Share ') + title}
                >
                  <Share2 />
                </button>
              </div>
            )
          })}
        </div>
      </section>
      <section class="make-banner section-line">
        <Stationery kind="create" />
        <div class="make-copy">
          <h2>
            {hasDraft ? t('接着做你的练习图', 'Pick up your card') : t('给家人做练习图', 'Make a card')}
          </h2>
          <p>
            {hasDraft
              ? t(
                  '草稿还在这个页面里，刷新前记得保存。',
                  'Your draft is in this tab. Save the picture before reloading.',
                )
              : t(
                  '用手机截图，圈出每一步要点的位置。',
                  'Use your own screenshots to show where to tap, one step at a time.',
                )}
          </p>
        </div>
        <button class="btn primary" onClick={create}>
          {hasDraft ? t('继续制作', 'Resume draft') : t('开始制作', 'Get started')}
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
    <section class="arrival">
      <Back action={home} />
      <div
        class={'intake reader ' + (drag ? 'drag' : '')}
        onDragOver={e => {
          e.preventDefault()
          dragging(true)
        }}
        onDragLeave={e => {
          if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget))
            dragging(false)
        }}
        onDrop={e => {
          e.preventDefault()
          dragging(false)
          void pick(e.dataTransfer?.files[0])
        }}
      >
        <div class="intake-visual">
          <Stationery kind="open" />
        </div>
        <div class="intake-body">
          <h1>{t('打开练习图', 'Open a card')}</h1>
          <p>
            {t(
              '先把家人发来的练习图存到相册，再选中整张原图。记得保留底部的小方格。',
              'Save the whole picture from someone you trust, including the strip along the bottom. Then open it here.',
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
          <button class="btn primary full" disabled={busy} onClick={() => input.current?.click()}>
            <FileImage />
            {busy ? t('正在读取…', 'Reading…') : t('选择练习图', 'Choose a picture')}
          </button>
          <button class="btn soft full" disabled={busy} onClick={tryCard}>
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
      </div>
    </section>
  )
}
