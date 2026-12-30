import { cueStyle } from './cues.ts'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Pointer,
  Pause,
  Play,
  RotateCcw,
  Turtle,
} from 'lucide-preact'
import type { Lesson } from './model.ts'
import { Badge } from './artwork.tsx'
import { CloseUp } from './review.tsx'
import { stepDuration } from './rehearsal.ts'
import { useWords } from './ui.tsx'

interface WatchProps {
  lesson: Lesson
  // Demo chapters index the original lesson. A retry can have fewer steps,
  // and a help link can open any chapter before the recipient has practiced.
  from: number
  practiceAt: number
  paused: boolean
  blocked: boolean
  practice: () => void
}

// Watching and tapping have separate state. A demo never calls a practice
// handler or marks a step complete, even when the viewer reaches the end.
export function Watch({ lesson, from, practiceAt, paused, blocked, practice }: WatchProps) {
  const t = useWords()
  const [at, move] = useState(from)
  const [running, play] = useState(
    () => !paused && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [slow, setSlow] = useState(false)
  const [ended, end] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const total = lesson.steps.length
  const step = lesson.steps[at]!
  const duration = stepDuration(step.text, slow)
  const last = at === total - 1
  const active = running && !blocked
  // Put the magnifier on the opposite side on short and wide displays.
  const high = step.point.y > 0.6 || (step.point.y >= 0.4 && step.point.x >= 0.5)
  const btnLabel = ended ? t('再看一遍', 'Replay') : active ? t('暂停', 'Pause') : t('播放', 'Play')

  function jump(n: number) {
    if (n < 0 || n >= total) return
    play(false)
    end(false)
    move(n)
  }
  function toggle() {
    if (ended) {
      move(0)
      end(false)
    }
    play(!running)
  }
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    function pause() {
      play(false)
    }
    function visibility() {
      if (document.hidden) pause()
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', pause)
    reduced.addEventListener('change', pause)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', pause)
      reduced.removeEventListener('change', pause)
    }
  }, [])
  useEffect(() => {
    if (blocked) play(false)
    if (!active) return
    const tick = window.setTimeout(() => {
      if (document.hidden) {
        play(false)
        return
      }
      if (last) {
        play(false)
        end(true)
      } else move(at + 1)
    }, duration)
    return () => window.clearTimeout(tick)
  }, [active, blocked, at, duration, last])
  useLayoutEffect(() => {
    function key(event: KeyboardEvent) {
      if (blocked || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return
      if (event.key === 'ArrowLeft') jump(at - 1)
      else if (event.key === 'ArrowRight') jump(at + 1)
      else if (event.key === 'Escape') practice()
      else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) toggle()
      else if (event.key === 'Tab') {
        play(false)
        return
      } else return
      event.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <section
      class={'walk' + (active ? ' is-playing' : '') + (ended ? ' is-ended' : '')}
      data-step={at}
      data-topic={lesson.topic}
      aria-label={t('分步演示', 'Step-by-step demo')}
    >
      <div class="walk-copy">
        <div class="walk-heading">
          {lesson.topic ? <Badge id={lesson.topic} /> : <CirclePlay />}
          <span dir="auto" title={lesson.title}>
            {lesson.title}
          </span>
          <strong class="walk-count">
            {ended ? t('演示结束', 'Demo over') : t('演示 ', 'Demo ')}
            {!ended && at + 1 + ' / ' + total}
          </strong>
        </div>
        <div class="walk-progress" aria-hidden="true">
          {lesson.steps.map((_, n) => (
            <i
              key={n}
              style={n === at ? { '--time': duration + 'ms' } : undefined}
              class={n === at ? 'current' : n < at ? 'past' : ''}
            />
          ))}
        </div>
        <h1
          ref={heading}
          tabIndex={-1}
          lang={lesson.lang}
          dir="auto"
          aria-live={active ? 'off' : 'polite'}
        >
          {step.text}
        </h1>
        <div class="transport">
          <button type="button" class="btn primary play-toggle" onClick={toggle}>
            {ended ? (
              <RotateCcw />
            ) : active ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
            {btnLabel}
          </button>
          <button
            class="round previous"
            aria-label={t('演示上一步', 'Previous demo step')}
            disabled={!at}
            onClick={() => jump(at - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            class="round next"
            aria-label={t('演示下一步', 'Next demo step')}
            disabled={last}
            onClick={() => jump(at + 1)}
          >
            <ChevronRight />
          </button>
          <button class="icon-text slow" aria-pressed={slow} onClick={() => setSlow(!slow)}>
            <Turtle />
            {t('慢放', 'Slow')}
          </button>
        </div>
        <div
          class="chapters"
          role="group"
          aria-label={t('点选步骤，暂停查看', 'Choose a step to pause and inspect')}
        >
          {lesson.steps.map((s, n) => (
            <button
              key={n}
              class="chapter"
              aria-current={at === n ? 'step' : undefined}
              onClick={() => jump(n)}
            >
              <span class="order-no">{n + 1}</span>
              <span class="chapter-text" dir="auto" lang={lesson.lang}>
                {s.text}
              </span>
              <CloseUp step={s} />
            </button>
          ))}
        </div>
        <button class="btn full try-now" onClick={practice}>
          {practiceAt > 0
            ? t('回到第 ' + (practiceAt + 1) + ' 步练习', 'Resume at step ' + (practiceAt + 1))
            : paused
              ? t('从第 1 步开始练', 'Practice from step 1')
              : t('轮到我练', 'Let me try')}
          <ArrowRight />
        </button>
        <p class="walk-note">
          {paused && at === from && !active && !ended
            ? t(
                '已停在家人提到的这一步。可以播放，也可以前后翻看。',
                'Paused at the shared step. Press Play or move through the steps.',
              )
            : t(
                '只演示图片上的操作，不会替你点手机。',
                'This demo only plays on pictures. Your phone stays as it is.',
              )}
        </p>
      </div>
      <div class="walk-visual" style={{ '--ratio': String(step.w / step.h) }}>
        <div key={at} class="guide-screen">
          <img src={step.src} alt="" draggable={false} width={step.w} height={step.h} />
          <div class="spotlight" aria-hidden="true">
            <span
              class="focus-hole"
              style={{
                ...cueStyle(step),
                left: step.point.x * 100 + '%',
                top: step.point.y * 100 + '%',
              }}
            />
          </div>
          <span
            aria-hidden="true"
            class={
              'demo-pointer' + (step.point.y > 0.7 ? ' above' : '') + (step.point.x > 0.7 ? ' left' : '')
            }
            style={{ left: step.point.x * 100 + '%', top: step.point.y * 100 + '%' }}
          >
            <span>
              <Pointer fill="white" />
            </span>
          </span>
        </div>
        <div class={'walk-lens' + (high ? ' high' : ' low')} aria-hidden="true">
          <CloseUp step={step} />
        </div>
      </div>
    </section>
  )
}
