import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize,
  Minimize,
  Presentation,
  QrCode,
  RotateCcw,
} from 'lucide-preact'
import { Badge } from './artwork.tsx'
import { classDeck } from './classroom-steps.ts'
import { cueStyle } from './cues.ts'
import type { Lesson } from './model.ts'
import { planLink } from './plan.ts'
import { Code } from './qrcode.tsx'
import { CloseUp } from './review.tsx'
import { useWords } from './ui.tsx'

type Props = { lessons: Lesson[]; exit: () => void }

export function Classroom({ lessons, exit }: Props) {
  const t = useWords()
  const deck = classDeck(lessons)
  if (!deck)
    return (
      <section>
        <h1>{t('请在课单中选一到四项内置练习。', 'Pick one to four built-in lessons in your plan.')}</h1>
        <button class="btn primary class-exit" onClick={exit}>
          <ChevronLeft />
          {t('返回课单', 'Back to plan')}
        </button>
      </section>
    )
  return <Board key={deck.lang + deck.ids.join()} lessons={lessons} exit={exit} deck={deck} />
}

function Board({ lessons, exit, deck }: Props & { deck: NonNullable<ReturnType<typeof classDeck>> }) {
  const t = useWords()
  const { ids, starts, slides, lang } = deck
  const [at, move] = useState(0)
  const [revealed, reveal] = useState(false)
  const [takeaway, showCode] = useState(false)
  const [full, setFull] = useState(false)
  const [unavailable, warn] = useState(false)
  const board = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { topic, n, step, question } = slides[at]!
  const lesson = lessons[ids.indexOf(topic)]!
  const last = at === slides.length - 1
  const canExpand =
    document.fullscreenEnabled && typeof HTMLElement.prototype.requestFullscreen === 'function'
  const sizeLabel = full ? t('退出全屏', 'Exit full screen') : t('全屏', 'Full screen')
  const nextLabel = last
    ? t('下课，显示课单二维码', 'Finish and show the plan QR code')
    : t('下一步', 'Next step')

  function go(to: number) {
    if (to < 0 || to > slides.length) return
    if (to === slides.length) {
      showCode(true)
      return
    }
    showCode(false)
    reveal(false)
    move(to)
  }

  async function toggleFull() {
    warn(false)
    try {
      if (document.fullscreenElement === board.current) await document.exitFullscreen()
      else await board.current?.requestFullscreen()
    } catch {
      warn(true)
    }
  }

  function leave() {
    if (document.fullscreenElement === board.current) void document.exitFullscreen().catch(() => {})
    exit()
  }

  useLayoutEffect(() => {
    const sync = () => setFull(document.fullscreenElement === board.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (board.current) board.current.scrollTop = 0
    window.scrollTo(0, 0)
  }, [takeaway])

  useLayoutEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing)
        return
      if (
        event.repeat &&
        ['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ' ', 'Enter'].includes(event.key)
      ) {
        event.preventDefault()
        return
      }
      if (event.key === 'Escape') {
        // The browser owns the first Escape while in full screen.
        if (full || document.fullscreenElement || event.repeat) return
        leave()
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        if (takeaway) showCode(false)
        else go(at - 1)
      } else if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        if (!takeaway) go(at + 1)
      } else if (event.key === 'End') showCode(true)
      else if (event.key === 'Home') go(0)
      else if (/^[1-4]$/.test(event.key)) {
        const start = starts[Number(event.key) - 1]
        if (start !== undefined) go(start)
      } else if (
        !takeaway &&
        (event.key.toLowerCase() === 'r' ||
          (event.key === ' ' && !(event.target instanceof HTMLButtonElement)))
      ) {
        if (!event.repeat) reveal(!revealed)
      } else return
      event.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <section
      ref={board}
      class="classroom"
      aria-label={t('一起讲', 'Teach together')}
      data-step={takeaway ? undefined : n}
      data-topic={takeaway ? undefined : topic}
      data-revealed={String(!takeaway && revealed)}
    >
      <div class="class-bar">
        <button class="class-exit" onClick={leave}>
          <ChevronLeft />
          {t('返回课单', 'Back to plan')}
        </button>
        <strong>
          <Presentation />
          {t('一起讲', 'Teach together')}
        </strong>
        <div class="class-tools">
          {canExpand && (
            <button
              class="class-fullscreen"
              onClick={toggleFull}
              aria-label={sizeLabel}
              title={sizeLabel}
            >
              {full ? <Minimize /> : <Maximize />}
              <span>{sizeLabel}</span>
            </button>
          )}
          {!takeaway && (
            <button class="class-end" onClick={() => showCode(true)} aria-keyshortcuts="End">
              <QrCode />
              {t('扫码练', 'Plan QR')}
            </button>
          )}
        </div>
      </div>
      {unavailable && (
        <p role="status" class="notice">
          {t(
            '无法切换全屏，可在当前窗口继续讲。',
            'Full screen is unavailable. Continue in this window.',
          )}
        </p>
      )}
      {takeaway ? (
        <div class="class-takeaway">
          <div class="class-mat">
            <Code url={planLink(ids, lang, location)} />
          </div>
          <div class="class-copy">
            <h1 ref={heading} tabIndex={-1}>
              {t('扫码，一起练', 'Scan to practice together')}
            </h1>
            <p>
              {t(
                '用手机扫码打开这份课单，按自己的节奏练。首次打开需要联网。',
                'Scan the code to practice at your own pace. The first visit needs internet access.',
              )}
            </p>
            <ol>
              {lessons.map(l => (
                <li key={l.topic}>{l.title}</li>
              ))}
            </ol>
            <div class="class-return">
              <button class="class-resume" onClick={() => showCode(false)}>
                <ChevronLeft />
                {t('回到刚才那步', 'Back to slide')}
              </button>
              <button class="class-restart" onClick={() => go(0)} aria-keyshortcuts="Home">
                <RotateCcw />
                {t('从头讲', 'Start over')}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div class="class-stage">
          <div class="class-mat" style={{ '--ratio': String(step.w / step.h) }}>
            <div class="class-phone">
              <img
                key={at}
                src={step.src}
                width={step.w}
                height={step.h}
                draggable={false}
                alt={t('模拟手机画面', 'Practice phone screen')}
              />
              {revealed && (
                <span
                  class="ring"
                  aria-hidden="true"
                  style={{
                    ...cueStyle(step),
                    left: step.point.x * 100 + '%',
                    top: step.point.y * 100 + '%',
                  }}
                />
              )}
            </div>
          </div>
          <div class="class-copy">
            <div class="class-prompt" aria-live="polite" aria-atomic="true">
              <div class="class-count">
                <Badge id={topic} />
                <strong>{lesson.title}</strong>
                <span>
                  {t('第 ', 'Step ')}
                  {n + 1} / {lesson.steps.length}
                  {t(' 步', '')}
                </span>
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {revealed ? step.text : question}
              </h1>
            </div>
            {revealed ? (
              <div class={'class-detail ' + (step.point.y > 0.5 ? 'high' : 'low')}>
                <CloseUp step={step} />
              </div>
            ) : (
              <p class="class-invite">
                {t('先在图上指一指，再看答案。', 'Point to your choice before showing the answer.')}
              </p>
            )}
            <div class="class-controls">
              <button
                class="class-prev"
                aria-label={t('上一步', 'Previous step')}
                aria-keyshortcuts="ArrowLeft PageUp"
                disabled={!at}
                onClick={() => go(at - 1)}
              >
                <ChevronLeft />
                <span>{t('上一步', 'Previous')}</span>
              </button>
              <button
                class="class-reveal"
                aria-keyshortcuts="R"
                aria-expanded={revealed}
                title={t('按 R 键揭晓或收起答案', 'Press R to show or hide the answer')}
                onClick={() => reveal(!revealed)}
              >
                {revealed ? <EyeOff /> : <Eye />}
                {revealed ? t('收起答案', 'Hide answer') : t('揭晓答案', 'Show answer')}
              </button>
              <button
                class="class-next"
                aria-label={nextLabel}
                aria-keyshortcuts="ArrowRight PageDown"
                onClick={() => go(at + 1)}
              >
                <span>{last ? t('下课', 'Finish') : t('下一步', 'Next')}</span>
                {last ? <QrCode /> : <ChevronRight />}
              </button>
            </div>
          </div>
        </div>
      )}
      {!takeaway && ids.length > 1 && (
        <div class="class-topics" role="group" aria-label={t('切换练习', 'Switch lessons')}>
          {ids.map((id, i) => (
            <button
              key={id}
              class="class-topic"
              data-topic={id}
              aria-current={topic === id ? 'step' : undefined}
              aria-keyshortcuts={String(i + 1)}
              aria-label={i + 1 + '. ' + lessons[i]!.title}
              title={lessons[i]!.title}
              onClick={() => go(starts[i]!)}
            >
              <b>{i + 1}</b>
              <Badge id={id} />
              <span class="class-title">{lessons[i]!.title}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
