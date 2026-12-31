import type { ComponentChildren, JSX } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import {
  ArrowRight,
  CirclePlay,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sun,
} from 'lucide-preact'
import { GestureGuide } from './gesture-guide.tsx'
import { Badge } from './artwork.tsx'
import { Back, useWords } from './ui.tsx'
import { clamp } from './model.ts'
import type { Lang } from './model.ts'
import {
  brightnessGoal,
  distance,
  doubleTap,
  gestureDone,
  gestureIds,
  gestureStart,
  holdMs,
  holdPhase,
  nextGesture,
  photoDirection,
  pinchLevel,
  turnPhoto,
  zoomGoal,
  zoomLevel,
} from './gestures.ts'
import type { GestureId, GestureValues, Tap } from './gestures.ts'
import garden from '../art/garden-small.webp'
import park from '../art/park.webp'
import family from '../art/family.webp'

const album = [garden, park, family]

function point(e: PointerEvent): Tap {
  return { x: e.clientX, y: e.clientY, at: performance.now() }
}

// Chromium can suppress the next click immediately after a fling, even
// when the new tap began and ended on Next. Respect pointer cancellation,
// scrolling and movement. A normal click replaces this keyed work area
// before the fallback runs, so it always wins and cannot advance twice.
function Advance({ advance, children }: { advance: () => void; children: ComponentChildren }) {
  const press = useRef<{ id: number; start: Tap }>()
  function cancel() {
    press.current = undefined
  }
  return (
    <button
      class="btn primary gesture-next"
      onPointerDown={event => {
        press.current =
          event.pointerType === 'touch' && event.isPrimary
            ? { id: event.pointerId, start: point(event) }
            : undefined
      }}
      onPointerMove={event => {
        if (press.current && distance(press.current.start, point(event)) > 14) cancel()
      }}
      onPointerCancel={cancel}
      onPointerUp={event => {
        const tap = press.current
        cancel()
        if (
          !tap ||
          tap.id !== event.pointerId ||
          distance(tap.start, point(event)) > 14 ||
          performance.now() - tap.start.at > 600
        )
          return
        const button = event.currentTarget
        const { clientX: x, clientY: y } = event
        requestAnimationFrame(() => {
          if (button.isConnected && !document.hidden && button.contains(document.elementFromPoint(x, y)))
            button.click()
        })
      }}
      onClick={advance}
    >
      {children}
    </button>
  )
}

interface HoldProps {
  selected: boolean
  select: () => void
  hint: (state: 'hold' | 'retry' | '') => void
}

function HoldPhoto({ selected, select, hint }: HoldProps) {
  const t = useWords()
  const press = useRef<{ start: Tap; id: number; timer: number }>()
  function stop() {
    if (!press.current) return
    clearTimeout(press.current.timer)
    press.current = undefined
    hint('')
  }
  useLayoutEffect(() => {
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
      if (press.current) clearTimeout(press.current.timer)
    }
  }, [])
  return (
    <div class="gesture-mat">
      <svg class="gesture-thread" aria-hidden="true" viewBox="0 0 560 306" preserveAspectRatio="none">
        <path d="M-5 202Q113 183 104 137C96 101 60 134 95 157Q131 182 215 105M355 202Q407 124 454 132C493 141 472 179 448 138Q421 90 565 70" />
      </svg>
      <button
        class="gesture-hold"
        aria-label={t('选中照片', 'Select photo')}
        aria-pressed={selected}
        onContextMenu={e => e.preventDefault()}
        onPointerDown={e => {
          if (e.button !== 0 || selected || press.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          hint('hold')
          press.current = {
            start: point(e),
            id: e.pointerId,
            timer: window.setTimeout(() => {
              stop()
              if (!document.hidden) select()
            }, holdMs),
          }
        }}
        onPointerMove={e => {
          const down = press.current
          if (down?.id === e.pointerId && holdPhase(down.start, point(e)) === 'moved') {
            stop()
            hint('retry')
          }
        }}
        onPointerUp={e => {
          const down = press.current
          if (down?.id !== e.pointerId) return
          stop()
          if (holdPhase(down.start, point(e)) === 'complete') select()
          else hint('retry')
        }}
        onPointerCancel={stop}
        onLostPointerCapture={e => {
          if (press.current?.id === e.pointerId) stop()
        }}
        onBlur={stop}
        onClick={e => {
          // Keyboard and assistive activation do not require a timed press.
          if (e.detail === 0) select()
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 120 120" style={{ '--hold-time': holdMs + 'ms' }}>
          <circle cx="60" cy="60" r="56" pathLength="100" />
        </svg>
        <Badge id="photo" />
        <span class="gesture-check" aria-hidden="true">
          {selected && <Check />}
        </span>
      </button>
    </div>
  )
}

interface AlbumProps {
  mode: 'swipe' | 'zoom'
  photo: number
  level: number
  turn: (by: -1 | 1) => void
  zoom: (value: number) => void
  retry: () => void
}

function Album({ mode, photo, level, turn, zoom, retry }: AlbumProps) {
  const t = useWords()
  const swipe = mode === 'swipe'
  const [offset, slide] = useState(0)
  const contacts = useRef(new Map<number, Tap>()).current
  const first = useRef<Tap>()
  const lastTap = useRef<Tap>()
  const pinch = useRef<{ level: number; span: number }>()
  const labels = [
    t('花园里的合影', 'Together in the garden'),
    t('公园里的小巴士', 'The park bus'),
    t('母女合影', 'Mother and daughter'),
  ]
  const caption = labels[photo]!
  const counter = swipe ? photo + 1 + ' / ' + album.length : level + '%'

  function clear() {
    contacts.clear()
    slide(0)
    pinch.current = first.current = lastTap.current = undefined
  }
  function span() {
    const [a, b] = contacts.values()
    return distance(a!, b!)
  }
  function begin(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const down = point(e)
    contacts.set(e.pointerId, down)
    if (contacts.size === 1) {
      first.current = down
      return
    }
    // Neither finger of a pinch should later count as an individual tap.
    slide(0)
    first.current = lastTap.current = undefined
    pinch.current = !swipe && contacts.size === 2 ? { level, span: span() } : undefined
  }
  function move(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (!contacts.has(e.pointerId)) return
    const here = point(e)
    contacts.set(e.pointerId, here)
    if (pinch.current) {
      const start = pinch.current
      zoom(pinchLevel(start.level, start.span, span()))
    } else if (swipe && first.current) {
      const dx = here.x - first.current.x
      const width = e.currentTarget.clientWidth
      slide(Math.abs(dx) > Math.abs(here.y - first.current.y) ? clamp(dx, -width, width) : 0)
    } else if (first.current && distance(first.current, here) > 20) {
      first.current = lastTap.current = undefined
    }
  }
  function end(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (!contacts.has(e.pointerId)) return
    const start = first.current
    const here = point(e)
    contacts.delete(e.pointerId)
    first.current = pinch.current = undefined
    if (!start) return
    if (swipe) {
      slide(0)
      const by = photoDirection(start, here, e.currentTarget.clientWidth)
      if (by) turn(by)
      else retry()
    } else if (distance(start, here) <= 20 && here.at - start.at < 600) {
      if (doubleTap(lastTap.current, here)) {
        lastTap.current = undefined
        zoom(level + 50)
      } else {
        lastTap.current = here
        retry()
      }
    }
  }
  return (
    <div
      class="gesture-photo"
      role="group"
      tabIndex={0}
      aria-label={caption + ' ' + counter}
      aria-describedby="gesture-task"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={clear}
      onLostPointerCapture={e => {
        if (contacts.has(e.pointerId)) clear()
      }}
      onBlur={clear}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (swipe && e.key === 'ArrowLeft') turn(-1)
        else if (swipe && e.key === 'ArrowRight') turn(1)
        else if (!swipe && ['+', '=', 'ArrowRight'].includes(e.key)) zoom(level + 25)
        else if (!swipe && ['-', 'ArrowLeft'].includes(e.key)) zoom(level - 25)
        else return
        e.preventDefault()
      }}
    >
      {swipe ? (
        <div class="gesture-strip" style={{ '--slide': offset + 'px' }}>
          {[turnPhoto(photo, -1, album.length), photo, turnPhoto(photo, 1, album.length)].map(index => (
            <img key={index} src={album[index]} alt="" draggable={false} />
          ))}
        </div>
      ) : (
        <img
          src={album[photo]}
          alt=""
          draggable={false}
          style={{ transform: 'scale(' + level / 100 + ')' }}
        />
      )}
      <span aria-hidden="true">{counter}</span>
    </div>
  )
}

function Brightness({ value, set }: { value: number; set: (value: number) => void }) {
  const t = useWords()
  return (
    <div class="gesture-light">
      <img
        src={park}
        alt={t('公园里的合影', 'Together at the park')}
        draggable={false}
        style={{ filter: 'brightness(' + (0.35 + value / 100) + ')' }}
      />
      <label>
        <Sun />
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={value}
          aria-label={t('照片亮度', 'Photo brightness')}
          aria-valuetext={value + '%'}
          aria-describedby="gesture-task"
          style={{ '--value': value + '%' }}
          onInput={e => set(e.currentTarget.valueAsNumber)}
        />
        <strong aria-hidden="true">{value}%</strong>
      </label>
    </div>
  )
}

interface GesturePanelProps {
  lang: Lang
  home: () => void
  share?: ComponentChildren
  initial?: GestureId
  onSelect?: (id: GestureId) => void
}

export function GesturePanel({ lang, home, share, initial = 'hold', onSelect }: GesturePanelProps) {
  const t = useWords()
  const [id, setId] = useState(initial)
  const [watching, watch] = useState(false)
  const [values, setValues] = useState<GestureValues>(gestureStart)
  const [hint, setHint] = useState<'hold' | 'retry' | ''>('')
  const [attempt, setAttempt] = useState(0)
  const task = useRef<HTMLHeadingElement>(null)
  const done = gestureDone(values, id)
  const next = nextGesture(values, id)
  const finished = done && !next
  const names = {
    hold: t('长按', 'Hold'),
    swipe: t('滑动', 'Swipe'),
    drag: t('拖动', 'Drag'),
    zoom: t('放大', 'Zoom'),
  }
  const titles = {
    hold: t('按住照片 1 秒', 'Hold the photo for 1 second'),
    swipe: t('左右滑动换照片', 'Swipe left or right to change photos'),
    drag: t('向右拖到 ' + brightnessGoal + '%', 'Drag right to ' + brightnessGoal + '%'),
    zoom: t('双指张开，放大到 ' + zoomGoal + '%', 'Spread two fingers to reach ' + zoomGoal + '%'),
  }
  const tips = {
    hold:
      hint === 'hold'
        ? t('按住，等对勾出现。', 'Keep holding until you see a check mark.')
        : hint === 'retry'
          ? t('再试一次，按住照片别松手。', 'Try again. Keep your finger on the photo.')
          : t('看到对勾，就可以松手。', 'Lift your finger when the check mark appears.'),
    swipe:
      hint === 'retry'
        ? t('往旁边多滑一点，再松手。', 'Slide a little farther sideways before letting go.')
        : t('手指贴着照片，往左或往右滑。', 'Keep one finger on the picture as you slide.'),
    drag: t('按住圆钮，慢慢把照片调亮。', 'Move the knob to brighten the picture.'),
    zoom:
      hint === 'retry'
        ? t('在同一个地方，连点两下。', 'Tap twice in the same spot.')
        : t('也可以用一根手指连点两下。', 'You can also double-tap the picture.'),
  }
  const success = {
    hold: t('照片选中了。', 'Photo selected.'),
    swipe: t('换了一张照片。', 'You changed photos.'),
    drag: t('照片调亮了。', 'The picture is brighter.'),
    zoom: t('照片放大了。', 'You zoomed in.'),
  }
  useLayoutEffect(() => {
    setId(initial)
    setHint('')
  }, [initial])
  useLayoutEffect(() => {
    task.current?.focus({ preventScroll: true })
    task.current?.scrollIntoView({ block: 'nearest' })
  }, [id, attempt])

  function choose(key: GestureId) {
    setId(key)
    setHint('')
    if (key !== id) onSelect?.(key)
  }
  function retry(all: boolean) {
    setValues(current => (all ? gestureStart : { ...current, [id]: gestureStart[id] }))
    setAttempt(n => n + 1)
    choose(all ? 'hold' : id)
  }
  function select() {
    setValues(current => ({ ...current, hold: true }))
  }
  function turn(by: -1 | 1) {
    setValues(current => ({ ...current, swipe: turnPhoto(current.swipe, by, album.length) }))
  }
  function adjust(value: number) {
    setValues(current => ({ ...current, drag: clamp(value, 0, 100) }))
  }
  function zoom(value: number) {
    setValues(current => ({ ...current, zoom: zoomLevel(value) }))
  }
  const brightness = id === 'drag'
  const level = brightness ? values.drag : values.zoom
  const step = brightness ? 10 : 25
  const change = brightness ? adjust : zoom

  return (
    <section
      class="gesture-panel"
      lang={lang === 'zh' ? 'zh-CN' : 'en'}
      data-gesture={id}
      data-complete={String(done)}
      data-finished={String(finished)}
      data-hint={hint}
    >
      <div class="gesture-menu">
        <div class="gesture-return">
          <Back action={home} />
          {share}
        </div>
        <div class="gesture-title">
          <h1>{t('手势练习', 'Gesture practice')}</h1>
          <button class="icon-text blue motion-open" onClick={() => watch(true)}>
            <CirclePlay />
            {t('看示范', 'Demo')}
          </button>
        </div>
        {watching && (
          <GestureGuide
            key={id}
            id={id}
            name={names[id]}
            close={() => {
              watch(false)
              requestAnimationFrame(() => task.current?.focus({ preventScroll: true }))
            }}
          />
        )}
        <p class="safe">
          <ShieldCheck />
          {t('只在图上练，不会改动手机。', 'Practice only. Nothing changes on your phone.')}
        </p>
        <div class="gesture-choices" role="group" aria-label={t('选择手势', 'Choose a gesture')}>
          {gestureIds.map((key, i) => {
            const complete = gestureDone(values, key)
            return (
              <button
                key={key}
                aria-current={id === key ? 'step' : undefined}
                aria-label={names[key] + (complete ? t('，已完成', ', complete') : '')}
                onClick={() => choose(key)}
              >
                <span class={complete ? 'gesture-checked' : undefined} aria-hidden="true">
                  {complete ? <Check /> : i + 1}
                </span>
                {names[key]}
              </button>
            )
          })}
        </div>
      </div>
      <div class="gesture-work" key={id + attempt}>
        <h2 id="gesture-task" ref={task} tabIndex={-1}>
          {titles[id]}
        </h2>
        {id === 'hold' ? (
          <HoldPhoto selected={values.hold} select={select} hint={setHint} />
        ) : id === 'drag' ? (
          <Brightness value={values.drag} set={adjust} />
        ) : (
          <Album
            mode={id}
            photo={id === 'swipe' ? (values.swipe ?? 0) : 2}
            level={id === 'swipe' ? 100 : values.zoom}
            turn={turn}
            zoom={zoom}
            retry={() => setHint('retry')}
          />
        )}
        <p role="status">
          {(brightness || id === 'zoom') && <span class="screen-only-label">{level}% </span>}
          {done && <Check />}
          {finished
            ? t('四种手势都练过了。', 'You tried all four gestures.')
            : done
              ? success[id]
              : tips[id]}
        </p>
        <div class="gesture-alt">
          {id === 'hold' ? (
            <button class="btn soft" onClick={select} disabled={done}>
              {t('点一下选中', 'Select with one tap')}
            </button>
          ) : id === 'swipe' ? (
            <>
              <button class="btn soft" onClick={() => turn(-1)}>
                <ChevronLeft />
                {t('上一张', 'Previous')}
              </button>
              <button class="btn soft" onClick={() => turn(1)}>
                {t('下一张', 'Next photo')}
                <ChevronRight />
              </button>
            </>
          ) : (
            <>
              <button
                class="btn soft"
                disabled={level <= (brightness ? 0 : 100)}
                onClick={() => change(level - step)}
              >
                <Minus />
                {brightness ? t('暗一点', 'Dimmer') : t('缩小', 'Zoom out')}
              </button>
              <button
                class="btn soft"
                disabled={level >= (brightness ? 100 : 300)}
                onClick={() => change(level + step)}
              >
                <Plus />
                {brightness ? t('亮一点', 'Brighter') : t('放大', 'Zoom in')}
              </button>
            </>
          )}
        </div>
        <div class="gesture-actions">
          <button class="icon-text gesture-retry" onClick={() => retry(false)}>
            <RotateCcw />
            {t('再练一次', 'Try again')}
          </button>
          {done && (
            <Advance advance={() => (next ? choose(next) : retry(true))}>
              {next ? t('下一项', 'Next gesture') : t('从头再练', 'Start over')}
              {next ? <ArrowRight /> : <RotateCcw />}
            </Advance>
          )}
        </div>
      </div>
    </section>
  )
}
