import type { Topic } from './model.ts'
import family from '../art/family.webp'
import patchwork from '../art/patches.webp'

// Both the gallery and the practice screen use the same four fabric appliqués.
export function Badge({ id }: { id: Topic }) {
  return (
    <span class={'badge ' + id} aria-hidden="true">
      <img src={patchwork} alt="" width="660" height="660" draggable={false} />
    </span>
  )
}

export function Family() {
  return (
    <div class="family-scene" aria-hidden="true">
      <svg viewBox="0 0 600 310" class="thread" fill="none">
        <path
          d="M-28 313Q-6 250 49 238C128 221 123 150 94 146C70 142 64 169 93 183Q109 191 126 191C128 178 142 132 118 128C101 124 95 144 114 159Q158 199 228 151M470 87Q520 117 579 81T725 58"
          stroke="currentColor"
          stroke-width="2.1"
          stroke-linecap="round"
          stroke-dasharray="6 9"
        />
      </svg>
      <img
        src={family}
        alt=""
        width="860"
        height="716"
        class="hello-art"
        fetchpriority="high"
        draggable={false}
      />
      <svg class="little-thread" viewBox="0 0 138 90" fill="none">
        <path
          d="M34 88C74 78 97 27 78 26C62 25 64 45 90 53C103 45 114 29 103 24C85 16 88 78 150 55"
          stroke="#c8daff"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-dasharray="4 5"
        />
        <path fill="#ffe083" d="M27 27Q28 38 38 39Q28 40 27 52Q26 40 16 39Q26 38 27 27" />
        <path fill="#fff" d="M45 13Q46 19 51 20Q46 21 45 27Q44 21 39 20Q44 19 45 13" />
      </svg>
      <svg class="twinkles" viewBox="0 0 600 310">
        <path
          fill="#ffdb70"
          d="M115 46Q116 66 135 68Q116 70 115 91Q113 70 95 68Q113 66 115 46M552 170Q554 182 565 183Q554 185 552 197Q550 185 539 183Q550 182 552 170"
        />
        <path
          fill="#fffdf2"
          d="M143 26Q144 38 154 39Q144 40 143 52Q142 40 132 39Q142 38 143 26M73 206Q74 219 85 220Q74 221 73 234Q72 221 61 220Q72 219 73 206M525 121Q526 138 541 139Q526 140 525 157Q523 140 509 139Q523 138 525 121"
        />
      </svg>
    </div>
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
