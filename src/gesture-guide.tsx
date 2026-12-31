import { useLayoutEffect, useState, useRef } from 'preact/hooks'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Pointer, RotateCcw } from 'lucide-preact'
import { Dialog, useWords } from './ui.tsx'
import type { GestureId } from './gestures.ts'

const instructions: Record<GestureId, readonly [string, string][]> = {
  hold: [
    ['指尖放在照片上。', 'Put a finger on the picture.'],
    ['按住不动，心里慢慢数到一。', 'Hold still and slowly count to one.'],
    ['对勾出现后松手。', 'Lift your finger when a check mark appears.'],
  ],
  swipe: [
    ['一根手指放在照片右边。', 'Touch the right side of the picture.'],
    ['手指贴着屏幕往左滑。', 'Slide to the left without lifting your finger.'],
    ['松开手指，就能看到下一张。', 'Lift your finger to see the next picture.'],
  ],
  drag: [
    ['找到滑条上的圆钮，按住它。', 'Put a finger on the round knob.'],
    ['慢慢往右拖，照片会变亮。', 'Drag right slowly to brighten the picture.'],
    ['调到 70% 或更亮，松手。', 'Lift your finger at 70% or higher.'],
  ],
  zoom: [
    ['两根手指同时放在照片中间。', 'Put two fingertips near the middle of the picture.'],
    ['贴着屏幕，把两根手指往外分。', 'Slide both fingers apart, keeping them on the screen.'],
    ['照片放大后，两根手指一起松开。', 'When the picture is bigger, lift both fingers.'],
  ],
}

function Sketch({ id, at }: { id: GestureId; at: number }) {
  const moved = at > 0,
    lifted = at === 2
  const drag = id === 'drag',
    zoom = id === 'zoom',
    swipe = id === 'swipe'
  const slide = swipe && lifted
  // Draw the contact points and travel path in the same coordinates as the
  // controls. The diagram is inert and never calls a practice handler.
  const start = drag ? 123 : swipe ? 257 : zoom ? 209 : 180
  const end = drag ? 237 : swipe ? 103 : zoom ? 277 : 180
  const y = drag ? 137 : 88
  const left = Math.min(start, end),
    right = Math.max(start, end)
  return (
    <svg class="motion-sketch" viewBox="0 0 360 196" aria-hidden="true" data-stage={at}>
      <rect x="1" y="1" width="358" height="194" rx="24" fill="#e8f2ff" />
      <rect
        x="8"
        y="8"
        width="344"
        height="180"
        rx="18"
        stroke="#a5bddd"
        stroke-dasharray="5 4"
        fill="none"
      />
      <defs>
        <clipPath id="motion-frame">
          <rect x="42" y="17" width="276" height={drag ? 86 : 158} rx="14" />
        </clipPath>
      </defs>
      <g clip-path="url(#motion-frame)">
        <g class="motion-view" style={{ transform: zoom && moved ? 'scale(1.55)' : 'scale(1)' }}>
          <rect width="360" height="196" fill={slide ? '#ffdfbc' : '#b3d6ff'} />
          <circle cx={slide ? 228 : 111} cy={slide ? 88 : 60} r="24" fill="#ffbf41" />
          <path d="M2 135Q79 51 201 107T370 83V200H2" fill="#78bc9f" />
          <path d="M-10 180Q179 74 392 146V200H0" fill="#3a8978" />
          <g transform={slide ? 'translate(109 112)' : 'translate(180 83)'}>
            {Array.from({ length: 8 }, (_, i) => (
              <ellipse
                key={i}
                rx="8"
                ry="16"
                cy="-16"
                transform={'rotate(' + 45 * i + ')'}
                fill={slide ? '#fffdf5' : '#ffd04d'}
              />
            ))}
            <circle r="14" fill={slide ? '#ef9b35' : '#804414'} />
          </g>
          {drag && (
            <rect
              class="motion-shade"
              width="360"
              height="196"
              fill="#132440"
              opacity={moved ? 0.1 : 0.59}
            />
          )}
        </g>
      </g>
      {drag && (
        <>
          <path d="M48 137H312" stroke="#b0c8e4" strokeWidth="10" strokeLinecap="round" />
          <path
            class="motion-track"
            d="M48 137H312"
            stroke="#244dcc"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="264"
            strokeDashoffset={moved ? 75 : 189}
          />
          <circle
            class="motion-knob"
            cx={moved ? end : start}
            cy={y}
            r="17"
            stroke="#244dcc"
            strokeWidth="5"
            fill="white"
          />
        </>
      )}
      {id === 'hold' && (
        <>
          <circle
            cx="278"
            cy="55"
            r="19"
            fill={lifted ? '#11684c' : 'white'}
            stroke="white"
            strokeWidth="2"
          />
          {lifted ? (
            <path
              d="M267 55l7 7 15-16"
              stroke="white"
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
            />
          ) : (
            <circle
              class="motion-time"
              transform="rotate(-90 278 55)"
              cx="278"
              cy="55"
              r="16"
              stroke="#244dcc"
              strokeWidth="5"
              strokeDasharray="101"
              strokeDashoffset={moved ? 0 : 99}
              fill="none"
            />
          )}
        </>
      )}
      {swipe &&
        [0, 1, 2].map(i => (
          <circle key={i} r="5" cy="158" cx={160 + 20 * i} fill={i === +slide ? 'white' : '#194961'} />
        ))}
      {(zoom ? [1, -1] : [1]).map(side => (
        <g key={side} transform={side < 0 ? 'translate(360 0) scale(-1 1)' : undefined}>
          {id !== 'hold' && !lifted && (
            <g transform={swipe ? 'translate(360 0) scale(-1 1)' : undefined}>
              <path
                d={'M' + left + ' ' + y + 'H' + right}
                stroke="#163566"
                strokeWidth="5"
                strokeDasharray="4 9"
                strokeLinecap="round"
              />
              <path
                d={'M' + (right - 13) + ' ' + (y - 11) + 'l13 11-13 11'}
                fill="none"
                stroke="#163566"
                strokeWidth="5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          )}
          <g
            class="motion-pointer"
            style={{
              transform: 'translate(' + (moved ? end : start) + 'px,' + (y + (lifted ? 42 : 0)) + 'px)',
              opacity: lifted ? 0 : 1,
            }}
          >
            <circle r="18" fill="#ffefc5" stroke="#c1491b" strokeWidth="4" />
            <Pointer x="-21" y="-4" size="63" color="#162e56" strokeWidth="1.6" fill="#fffdf9" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export function GestureGuide({ id, name, close }: { id: GestureId; name: string; close: () => void }) {
  const t = useWords()
  const [at, step] = useState(0)
  const [playing, play] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden,
  )
  const last = at === 2
  const guide = useRef<HTMLDivElement>(null)
  // Stopping the timer alone would let the hand and photo finish sliding.
  // Freeze the transitions on the illustration, leaving the controls active.
  function animations() {
    return guide.current?.querySelector('.motion-sketch')?.getAnimations?.({ subtree: true }) ?? []
  }
  function pause() {
    for (const animation of animations()) if (animation.playState === 'running') animation.pause()
    play(false)
  }
  function toggle() {
    if (playing) {
      pause()
      return
    }
    if (last) step(0)
    else for (const animation of animations()) if (animation.playState === 'paused') animation.play()
    play(true)
  }
  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    reduced.addEventListener('change', pause)
    return () => {
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
      reduced.removeEventListener('change', pause)
    }
  }, [])
  useLayoutEffect(() => {
    if (!playing || last) return
    const timer = setTimeout(() => {
      step(at + 1)
      if (at === 1) play(false)
    }, 2400)
    return () => clearTimeout(timer)
  }, [at, playing, last])
  function move(to: number) {
    for (const animation of animations()) if (animation.playState === 'paused') animation.finish()
    play(false)
    step(to)
  }
  return (
    <Dialog title={name + t('示范', ' demo')} close={close}>
      <div class="gesture-guide" ref={guide}>
        <Sketch id={id} at={at} />
        <div class="motion-caption" role="status" aria-atomic="true">
          <strong>{at + 1} / 3</strong>
          <span>{t(...instructions[id][at]!)}</span>
        </div>
        <div class="motion-buttons">
          <button
            class="round"
            disabled={!at}
            onClick={() => move(at - 1)}
            aria-label={t('上一步', 'Previous step')}
          >
            <ChevronLeft />
          </button>
          <button class="btn soft" onClick={toggle}>
            {last ? <RotateCcw /> : playing ? <Pause /> : <Play />}
            {last ? t('再看一遍', 'Replay') : playing ? t('暂停', 'Pause') : t('播放', 'Play')}
          </button>
          <button
            class="round"
            disabled={last}
            onClick={() => move(at + 1)}
            aria-label={t('下一步', 'Next step')}
          >
            <ChevronRight />
          </button>
        </div>
        <button class="btn full primary motion-try" onClick={close}>
          {t('轮到我练', 'Let me try')}
          <ArrowRight />
        </button>
      </div>
    </Dialog>
  )
}
