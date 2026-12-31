import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import { Check, RotateCcw, TriangleAlert } from 'lucide-preact'
import { canCrop, croppedTap, cropStep } from './crop.ts'
import { clamp, rectangle, relativePoint } from './model.ts'
import type { DraftStep, Point, Rect } from './model.ts'
import { Dialog, useWords } from './ui.tsx'

interface Props {
  step: DraftStep
  close: () => void
  save: (next: DraftStep) => void
}
type Pointer = JSX.TargetedPointerEvent<HTMLDivElement>

export function CropDialog({ step, close, save }: Props) {
  const t = useWords()
  const { w, h } = step
  const full = { x: 0, y: 0, w, h }
  const [box, select] = useState<Rect>(full)
  const [corner, anchor] = useState<Point | null>(null)
  const [preview, show] = useState<Rect | null>(null)
  const [cursor, aim] = useState<Point | null>(null)
  const [busy, working] = useState(false)
  const [error, fail] = useState(false)
  const drag = useRef<{ id: number; from: Point; x: number; y: number } | null>(null)
  const active = useRef(true)
  useLayoutEffect(
    () => () => {
      active.current = false
    },
    [],
  )

  function choose(next: Rect) {
    drag.current = null
    select(next)
    show(null)
    anchor(null)
    aim(null)
    fail(false)
  }
  function locate(e: Pointer) {
    const p = relativePoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
    return { x: Math.round(p.x * w), y: Math.round(p.y * h) }
  }
  function start(e: Pointer) {
    if (busy || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, from: corner ?? locate(e), x: e.clientX, y: e.clientY }
    aim(null)
    show(null)
    fail(false)
  }
  function move(e: Pointer) {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    // Allow a little movement when the user just wants to tap a corner.
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 4
    const next = locate(e)
    const region = rectangle(d.from, next)
    const selection = (corner || moved) && region.w && region.h ? region : null
    if (e.type === 'pointerup') {
      drag.current = null
      if (selection) choose(selection)
      else {
        anchor(next)
        show(null)
      }
    } else show(selection)
  }
  function cancelDrag(e: Pointer) {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    show(null)
  }
  function key(e: JSX.TargetedKeyboardEvent<HTMLDivElement>) {
    if (busy || drag.current || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
    const p = cursor ?? corner ?? box
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (e.repeat) return
      if (corner) {
        const next = rectangle(corner, p)
        if (next.w && next.h) choose(next)
      } else anchor({ x: p.x, y: p.y })
      return
    }
    const dx = e.shiftKey ? 1 : Math.round(w / 40)
    const dy = e.shiftKey ? 1 : Math.round(h / 40)
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-dx, 0],
      ArrowRight: [dx, 0],
      ArrowUp: [0, -dy],
      ArrowDown: [0, dy],
    }
    const delta = offsets[e.key]
    if (!delta) return
    e.preventDefault()
    const next = { x: clamp(p.x + delta[0], 0, w), y: clamp(p.y + delta[1], 0, h) }
    aim(next)
    if (corner) show(rectangle(corner, next))
  }
  async function apply() {
    if (busy || corner || preview || drag.current || !canCrop(step, box)) return
    working(true)
    try {
      const next = await cropStep(step, box)
      if (active.current) save(next)
    } catch {
      if (!active.current) return
      fail(true)
      working(false)
    }
  }

  const current = preview ?? box
  const unchanged = current.w === w && current.h === h
  const valid = canCrop(step, current)
  const losesTap = valid && step.point && !croppedTap(step, current)
  const warning = error || (!corner && ((!unchanged && !valid) || losesTap))
  const keys = t(
    '方向键移动，按住 Shift 微调，回车选两个对角。',
    'Move with arrows, Shift for one pixel. Press Enter at each corner.',
  )
  const tooSmall =
    Math.min(current.w, current.h) < 64
      ? t('框太小。每边至少要有 64 像素。', 'Too small. Each side needs at least 64 pixels.')
      : t('框太窄。请把短边拉长一些。', 'Too narrow. Make the shorter side longer.')
  const right = w - box.x - box.w
  const bottom = h - box.y - box.h
  function edge(label: string, value: number, space: number, adjust: (delta: number) => Rect) {
    return (
      <label>
        {label}
        <span aria-hidden="true">{value} px</span>
        <input
          type="range"
          min={0}
          max={Math.max(value, value + space - 64)}
          value={value}
          aria-valuetext={t(value + ' 像素', value + ' pixels')}
          onInput={e => choose(adjust(e.currentTarget.valueAsNumber - value))}
        />
      </label>
    )
  }
  const pointStyle = (p: Point) => ({ left: (100 * p.x) / w + '%', top: (100 * p.y) / h + '%' })
  return (
    <Dialog wide title={t('裁剪这一步的截图', 'Crop this screenshot')} close={close}>
      <div class="crop-dialog">
        <p id="crop-help">
          <span>
            {t(
              '拖出方框，或依次点两个对角。只保留框里的画面。',
              'Drag a box or tap opposite corners. Keep only what’s inside.',
            )}
          </span>
          <span class="crop-keys">{keys}</span>
        </p>
        <div class="crop-preview">
          <div
            class="crop-stage"
            role="button"
            tabIndex={busy ? -1 : 0}
            aria-disabled={busy}
            aria-label={t('选择要保留的画面', 'Select the area to keep')}
            aria-describedby="crop-help crop-status"
            style={{ '--ratio': String(w / h) }}
            onKeyDown={key}
            onBlur={() => {
              aim(null)
              if (!drag.current) show(null)
            }}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={move}
            onPointerCancel={cancelDrag}
            onLostPointerCapture={cancelDrag}
          >
            <img src={step.src} width={w} height={h} alt="" draggable={false} />
            {step.masks.map((r, i) => (
              <span
                key={i}
                class="mask"
                style={{
                  left: 100 * r.x + '%',
                  top: 100 * r.y + '%',
                  width: 100 * r.w + '%',
                  height: 100 * r.h + '%',
                }}
              />
            ))}
            {step.point && (
              <span
                class="ring"
                style={{ left: 100 * step.point.x + '%', top: 100 * step.point.y + '%' }}
              />
            )}
            <span
              class="crop-box"
              style={{
                ...pointStyle(current),
                width: (100 * current.w) / w + '%',
                height: (100 * current.h) / h + '%',
              }}
            />
            {corner && <span class="cross" style={pointStyle(corner)} />}
            {cursor && <span class="cross" style={pointStyle(cursor)} />}
          </div>
        </div>
        <fieldset class="crop-options" disabled={busy}>
          <div class="crop-size">
            <strong>
              {current.w} × {current.h} px
            </strong>
            <button
              class="icon-text blue crop-reset"
              disabled={unchanged && !corner && !cursor}
              onClick={() => choose(full)}
            >
              <RotateCcw />
              {t('还原全图', 'Reset')}
            </button>
          </div>
          <details class="crop-fine">
            <summary>{t('微调四边', 'Fine-tune edges')}</summary>
            <div>
              {edge(t('上边', 'Top'), box.y, box.h, d => ({ ...box, y: box.y + d, h: box.h - d }))}
              {edge(t('下边', 'Bottom'), bottom, box.h, d => ({ ...box, h: box.h - d }))}
              {edge(t('左边', 'Left'), box.x, box.w, d => ({ ...box, x: box.x + d, w: box.w - d }))}
              {edge(t('右边', 'Right'), right, box.w, d => ({ ...box, w: box.w - d }))}
            </div>
          </details>
          <p role="status" id="crop-status" class={warning ? 'crop-warning' : ''}>
            {warning && <TriangleAlert />}
            {error
              ? t(
                  '裁剪失败。截图没变，请重试。',
                  'Crop failed. Your screenshot is unchanged. Try again.',
                )
              : corner
                ? t('再选另一个对角。', 'Choose the opposite corner.')
                : !unchanged && !valid
                  ? tooSmall
                  : losesTap
                    ? t(
                        '会裁掉原来的点击位置。裁剪后请重新标位置。',
                        'This will remove the tap. Mark a new spot after cropping.',
                      )
                    : t(
                        '只改这一步。裁剪后请检查遮挡。',
                        'Only this step changes. Check your covers after cropping.',
                      )}
          </p>
          <div class="crop-actions">
            <button class="btn outline" onClick={close}>
              {t('取消', 'Cancel')}
            </button>
            <button
              class="btn primary crop-apply"
              disabled={!valid || !!corner || !!preview}
              aria-describedby="crop-status"
              onClick={apply}
            >
              <Check />
              {busy ? t('正在裁剪…', 'Cropping…') : t('应用裁剪', 'Apply crop')}
            </button>
          </div>
        </fieldset>
      </div>
    </Dialog>
  )
}
