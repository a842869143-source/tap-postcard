import { groupOf } from './model.ts'
import type { Topic } from './model.ts'
import park from '../art/park.webp'
import room from '../art/room.webp'
import pocket from '../art/room-small.webp'
import workshop from '../art/workshop.webp'
import { patches } from './patches.ts'

// Both the gallery and the practice screen use the same fabric appliqués.
export function Badge({ id }: { id: Topic }) {
  return (
    <span class={'badge ' + id} aria-hidden="true">
      <img src={patches[groupOf(id)]} alt="" width="660" height="660" draggable={false} />
    </span>
  )
}

export type Activity = 'gestures' | 'safety' | 'plan' | 'classroom'
export function Patch({ name }: { name: Activity }) {
  return (
    <span class={'badge patch-' + name} aria-hidden="true">
      <img src={workshop} alt="" width="544" height="544" draggable={false} />
    </span>
  )
}

export function Family({ outing }: { outing: boolean }) {
  return (
    <>
      {['garden-sky', 'family-scene'].map((layer, i) => (
        <picture class={layer} aria-hidden="true" key={layer}>
          {!outing && <source media="(max-width: 620px)" srcset={pocket} />}
          <img
            class={i === 1 ? 'hello-art' : ''}
            src={outing ? park : room}
            alt=""
            fetchpriority="high"
            draggable={false}
          />
        </picture>
      ))}
      <svg
        aria-hidden="true"
        class="airmail"
        viewBox="0 0 278 141"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M6 126C62 116 129 66 102 50C76 34 42 118 149 87Q180 78 213 46"
          stroke="#46759F"
          opacity=".78"
          strokeWidth="2.6"
          strokeDasharray="4 8"
        />
        <g strokeWidth="1.4" stroke="#ba701c">
          <path d="m204 24 64-13-30 53-10-22-14 10 1-15Z" fill="#eba83b" />
          <path d="m204 24 64-13-47 23Z" fill="#fff1bf" />
          <path d="m221 34 47-23-41 31-13 10Z" fill="#d8882c" />
          <path d="m227 42 41-31-30 53Z" fill="#ffcd50" />
        </g>
        <path d="m231 43 25-21m-43 4 30-7" stroke="white" strokeWidth="2.2" />
      </svg>
    </>
  )
}

// A tiny, non-interactive example. The marks suggest the printed strip but
// carry no data, so a screenshot of this illustration cannot open a card.
export function Stationery({ kind }: { kind: 'open' | 'create' }) {
  const open = kind === 'open'
  return (
    <div aria-hidden="true" class={'stationery ' + kind}>
      <div class="letter-back" />
      <div class="letter">
        <Badge id="photo" />
        <i />
        <i />
        <i />
        <span class="sample-strip" />
      </div>
      {open ? (
        <div class="letter-pocket">
          <svg viewBox="0 0 180 100" fill="none">
            <path fill="#2e5ed2" d="M0 0 90 54 180 0V88Q180 100 168 100H12Q0 100 0 88Z" />
            <path fill="#386ce1" d="m0 90 80-54q10-7 20 0l80 54q-2 10-11 10H11Q2 100 0 90Z" />
            <path
              d="m7 88 72-48q11-8 22 0l72 48"
              stroke="#c4d9ff"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-dasharray="4 4"
            />
            <path fill="#ffcf54" d="M90 69Q64 48 73 40Q80 32 90 41Q100 32 107 40Q116 48 90 69Z" />
          </svg>
        </div>
      ) : (
        <div class="pencil">
          <i />
        </div>
      )}
    </div>
  )
}
