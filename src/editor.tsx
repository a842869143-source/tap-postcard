import { useEffect, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  ImagePlus,
  MousePointerClick,
  Plus,
  Redo2,
  Share2,
  ShieldCheck,
  Square,
  Trash2,
  Undo2,
} from 'lucide-preact'
import { flatten, loadDraftImage } from './images.ts'
import {
  clamp,
  MAX_STEPS,
  MAX_TEXT,
  MAX_TITLE,
  ready,
  rectangle,
  relativePoint,
  validText,
} from './model.ts'
import type { Draft, DraftStep, Lesson, Point, Rect } from './model.ts'
import { Stationery } from './artwork.tsx'
import { useWords } from './ui.tsx'

function overlay(r: Rect) {
  return { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' }
}

function Markup({ s, change }: { s: DraftStep; change: (s: DraftStep) => void }) {
  const t = useWords()
  const [cover, masking] = useState(false)
  const [corner, setCorner] = useState<Point | null>(null)
  const [moving, paint] = useState<Point | null>(null)
  const [cursor, aim] = useState<Point>(s.point ?? { x: 0.5, y: 0.5 })
  const down = useRef<{ id: number; p: Point } | null>(null)
  const [keyboard, usingKeys] = useState(false)
  function clear() {
    down.current = null
    setCorner(null)
    paint(null)
  }
  function locate(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    return relativePoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
  }
  function choose(p: Point) {
    aim(p)
    if (cover) {
      if (!corner) {
        setCorner(p)
        return
      }
      const result = rectangle(corner, p)
      if (result.w < 0.007 || result.h < 0.007) return
      change({ ...s, masks: [...s.masks, result] })
    } else change({ ...s, point: p })
    clear()
  }
  function start(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = locate(e)
    down.current = { id: e.pointerId, p }
    usingKeys(false)
    if (cover && !corner) setCorner(p)
    paint(p)
  }
  function end(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (down.current?.id !== e.pointerId) return
    const p = locate(e)
    down.current = null
    paint(null)
    choose(p)
  }
  function key(e: JSX.TargetedKeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      clear()
      return
    }
    const d = e.shiftKey ? 0.005 : 0.025
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(cursor)
      return
    }
    const offsets: Record<string, [number, number]> = {
      ArrowUp: [0, -d],
      ArrowDown: [0, d],
      ArrowLeft: [-d, 0],
      ArrowRight: [d, 0],
    }
    const delta = offsets[e.key]
    if (delta) {
      e.preventDefault()
      const next = { x: clamp(cursor.x + delta[0]), y: clamp(cursor.y + delta[1]) }
      usingKeys(true)
      aim(next)
      paint(next)
    }
  }
  const target = !cover && moving ? moving : s.point
  const masks = corner && moving ? [...s.masks, rectangle(corner, moving)] : s.masks
  return (
    <section class="mark-panel">
      <div class="mode">
        <button
          aria-pressed={!cover}
          onClick={() => {
            clear()
            masking(false)
          }}
        >
          <MousePointerClick />
          {t('标位置', 'Mark a tap')}
        </button>
        <button
          aria-pressed={cover}
          onClick={() => {
            clear()
            masking(true)
          }}
        >
          <Square fill="currentColor" />
          {t('遮隐私', 'Cover details')}
        </button>
      </div>
      <p id="paint-instruction" aria-live="polite">
        {cover
          ? corner
            ? t('再点对角，完成遮挡。', 'Tap the opposite corner.')
            : t('拖出方框，或依次点两个对角。', 'Drag a box or tap two opposite corners.')
          : t('点一下家人要按的位置。', 'Tap the spot your family member should press.')}
      </p>
      <div class="paint-area">
        <div
          class="paint"
          data-mask={cover}
          role="button"
          tabIndex={0}
          aria-label={t(
            '标记截图，用方向键移动、回车确认',
            'Mark screenshot. Arrow keys to move, Enter to apply.',
          )}
          aria-describedby="paint-instruction"
          style={{ '--ratio': String(s.w / s.h) }}
          onPointerDown={start}
          onPointerMove={e => {
            if (down.current?.id === e.pointerId) paint(locate(e))
          }}
          onPointerUp={end}
          onPointerCancel={clear}
          onKeyDown={key}
          onBlur={() => {
            usingKeys(false)
            paint(null)
          }}
        >
          <img src={s.src} width={s.w} height={s.h} draggable={false} alt="" />
          {masks.map((r, i) => (
            <span key={i} class="mask" style={overlay(r)} />
          ))}
          {target && (
            <span class="ring" style={{ left: target.x * 100 + '%', top: target.y * 100 + '%' }} />
          )}
          {(corner || keyboard) && (
            <span
              class="cross"
              style={{
                left: (keyboard ? cursor : corner!).x * 100 + '%',
                top: (keyboard ? cursor : corner!).y * 100 + '%',
              }}
            />
          )}
        </div>
      </div>
      <div class="paint-actions">
        <button
          class="icon-text"
          disabled={!corner && !s.masks.length}
          onClick={() => {
            if (corner) clear()
            else change({ ...s, masks: s.masks.slice(0, -1) })
          }}
        >
          <Undo2 />
          {t('撤销遮挡', 'Undo cover')}
        </button>
        <span class="small">{t('已遮挡 ' + s.masks.length + ' 处', s.masks.length + ' covered')}</span>
      </div>
    </section>
  )
}

interface Props {
  draft: Draft
  update: (d: Draft) => void
  sample: () => void
  preview: (lesson: Lesson) => void
  share: (lesson: Lesson) => void
}
export function Editor({ draft, update, sample, preview, share }: Props) {
  const t = useWords()
  const [idx, select] = useState(0),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const [drag, dragging] = useState(false),
    [revision, rekey] = useState(0)
  const file = useRef<HTMLInputElement>(null)
  const replace = useRef(false)
  const active = useRef(true)
  const steps = draft.steps,
    s = steps[idx],
    count = steps.length
  const missing = steps.findIndex(step => !ready(step))
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  function setStep(step: DraftStep) {
    update({ ...draft, steps: steps.map((v, i) => (i === idx ? step : v)) })
    fail('')
  }
  function add(replacing = false) {
    replace.current = replacing
    file.current?.click()
  }
  function jump(index: number) {
    select(index)
    fail('')
    if (window.innerWidth <= 800) window.scrollTo(0, 0)
  }
  async function files(items: File[], replacing = false) {
    if (busy || !items.length) return
    if (items.length > (replacing ? 1 : MAX_STEPS - count)) {
      fail(
        replacing
          ? t('替换时只选一张图片。', 'Select one replacement.')
          : t('一张练习图最多放 5 步。', 'Up to 5 steps per card.'),
      )
      return
    }
    setBusy(true)
    fail('')
    try {
      const imports = []
      for (const item of items) imports.push(await loadDraftImage(item))
      if (!active.current) return
      if (replacing && s) {
        setStep({ ...imports[0]!, text: s.text })
        rekey(revision + 1)
      } else {
        update({ ...draft, steps: [...steps, ...imports] })
        jump(count)
      }
    } catch (e) {
      const msg = (e as Error).message
      fail(
        msg === 'shape'
          ? t(
              '图片过窄或过小。请先裁成一张手机屏幕的大小。',
              'Use a full phone screen, not a very thin or tiny image.',
            )
          : t(
              '图片无法读取。请选择 PNG、JPG 或 WebP，每张不超过 16 MB、2400 万像素。',
              'Choose PNG, JPG or WebP up to 16 MB and 24 megapixels.',
            ),
      )
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const list = Array.from(e.clipboardData?.files ?? [])
      if (list.length) {
        e.preventDefault()
        void files(list)
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  })

  function move(delta: number) {
    const to = idx + delta
    const next = [...steps]
    if (!next[to] || !s) return
    next[idx] = next[to]!
    next[to] = s
    update({ ...draft, steps: next })
    jump(to)
    rekey(revision + 1)
  }
  function remove() {
    if (
      !confirm(
        t(
          '从练习里移除这一步？手机里的原图不会被删。',
          'Remove this step from the draft? The original file is untouched.',
        ),
      )
    )
      return
    update({ ...draft, steps: steps.filter((_, i) => i !== idx) })
    jump(Math.max(0, idx - 1))
    rekey(revision + 1)
  }
  async function prepare(show: (l: Lesson) => void) {
    if (!validText(draft.title, MAX_TITLE)) {
      document.querySelector<HTMLInputElement>('.steps-bar input')?.focus()
      fail(t('请先写下练习名称。', 'Please enter a title.'))
      return
    }
    if (missing !== -1) {
      select(missing)
      fail(
        t(
          '请在这一步标出位置并写一句提示。',
          'Mark a spot and write one short instruction for this step.',
        ),
      )
      return
    }
    setBusy(true)
    fail('')
    try {
      const lesson = await flatten(draft)
      if (active.current) show(lesson)
    } catch {
      fail(t('图片处理失败，请换小一点的图片再试。', 'Try a smaller image.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      class="creator"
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
        void files(Array.from(e.dataTransfer?.files ?? []))
      }}
    >
      <input
        hidden
        type="file"
        ref={file}
        multiple
        accept="image/png,image/jpeg,image/webp"
        onChange={e => {
          void files(Array.from(e.currentTarget.files ?? []), replace.current)
          e.currentTarget.value = ''
        }}
      />
      {!s ? (
        <div class="arrival">
          <section class={'intake start-card ' + (drag ? 'drag' : '')}>
            <div class="intake-visual">
              <Stationery kind="create" />
            </div>
            <div class="intake-body">
              <h1>{t('做一张练习图', 'Make a practice card')}</h1>
              <p>
                {t(
                  '每一步选一张截图，圈出要按的位置，再写一句提示。最多可以做 5 步。',
                  'Choose one screenshot for each tap. Mark a spot and write a short instruction. Up to 5 steps.',
                )}
              </p>
              <button class="btn primary full" disabled={busy} onClick={() => add()}>
                <ImagePlus />
                {busy ? t('正在读取…', 'Reading…') : t('选择手机截图', 'Choose screenshots')}
              </button>
              <button class="btn soft full" onClick={sample}>
                {t('没有截图？用示例试做', 'Try with sample pictures')}
              </button>
              <span class="small">
                {t(
                  '支持粘贴、拖放或多选。PNG、JPG、WebP',
                  'Paste, drop or select PNG, JPG or WebP pictures.',
                )}
              </span>
              <p class="safe small">
                <ShieldCheck />
                {t(
                  '只在本机处理，刷新会清空草稿。请避开付款、验证码和身份信息。',
                  'Local only. Refreshing clears your draft. Avoid payments, codes or identity details.',
                )}
              </p>
              {error && (
                <p role="alert" class="warning">
                  {error}
                </p>
              )}
            </div>
          </section>
        </div>
      ) : (
        <fieldset disabled={busy} class="edit-layout">
          <div class="steps-bar">
            <label>
              {t('练习名称', 'Title')}
              <input
                type="text"
                maxLength={MAX_TITLE}
                value={draft.title}
                placeholder={t('例如，发一张照片', 'e.g. Send a photo')}
                onInput={e => {
                  update({ ...draft, title: e.currentTarget.value })
                  fail('')
                }}
              />
            </label>
            <div class="step-tabs">
              {steps.map((a, i) => (
                <button
                  key={i}
                  class={i === idx ? 'current' : ''}
                  aria-current={i === idx ? 'step' : undefined}
                  onClick={() => jump(i)}
                >
                  <span>{i + 1}</span>
                  {ready(a) && <Check />}
                </button>
              ))}
              {count < MAX_STEPS && (
                <button class="add-step" onClick={() => add()}>
                  <Plus />
                  {t('加一步', 'Add')}
                </button>
              )}
            </div>
          </div>
          <Markup key={idx + '-' + revision} s={s} change={setStep} />
          <div class="edit-form">
            <div class="step-move">
              <h1>{t('第 ' + (idx + 1) + ' 步', 'Step ' + (idx + 1))}</h1>
              <div>
                <button
                  class="round"
                  onClick={() => move(-1)}
                  disabled={idx === 0}
                  aria-label={t('前移这一步', 'Move earlier')}
                  title={t('前移', 'Move earlier')}
                >
                  <ArrowUp />
                </button>
                <button
                  class="round"
                  onClick={() => move(1)}
                  disabled={idx === count - 1}
                  aria-label={t('后移这一步', 'Move later')}
                  title={t('后移', 'Move later')}
                >
                  <ArrowDown />
                </button>
                <button
                  class="round"
                  onClick={remove}
                  aria-label={t('移除这一步', 'Remove step')}
                  title={t('移除', 'Remove')}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
            <label>
              {t('这一步怎么做？', 'What should they tap?')}
              <textarea
                rows={2}
                maxLength={MAX_TEXT}
                value={s.text}
                placeholder={t('例如，点右上角的「完成」', 'e.g. Tap Done in the top right')}
                onInput={e => setStep({ ...s, text: e.currentTarget.value.replace(/[\r\n]/g, ' ') })}
              />
            </label>
            <div class="step-tools">
              <span class={s.point ? 'good' : ''}>
                {s.point ? <Check /> : <MousePointerClick />}
                {s.point ? t('已标出位置', 'Spot marked') : t('还没标位置', 'Choose a spot')}
              </span>
              <button class="icon-text" onClick={() => add(true)}>
                <Redo2 />
                {t('替换截图', 'Replace')}
              </button>
            </div>
            <div class="next-step">
              {count > 1 && (
                <button class="btn outline" disabled={!idx} onClick={() => jump(idx - 1)}>
                  <ChevronLeft />
                  {t('上一步', 'Back')}
                </button>
              )}
              {idx < count - 1 ? (
                <button class="btn primary" onClick={() => jump(idx + 1)}>
                  {t('下一步', 'Next')}
                  <ChevronRight />
                </button>
              ) : (
                count < MAX_STEPS && (
                  <button class="btn outline" onClick={() => add()}>
                    <Plus />
                    {t('再加一步', 'Add step')}
                  </button>
                )
              )}
            </div>
            <p class="notice">
              {t(
                '用「遮隐私」盖住头像、姓名和号码。请勿制作付款、密码或验证码练习。草稿刷新后会清空。',
                'Cover names, faces and numbers. Skip payments, passwords and codes. Refreshing clears this draft.',
              )}
            </p>
            {error && (
              <p role="alert" class="warning">
                {error}
              </p>
            )}
            <div class="editor-actions">
              <button class="btn soft" onClick={() => prepare(preview)}>
                <Eye />
                {t('试练', 'Preview')}
              </button>
              <button class="btn primary" onClick={() => prepare(share)}>
                <Share2 />
                {t('检查并分享', 'Review & share')}
              </button>
            </div>
          </div>
        </fieldset>
      )}
    </section>
  )
}
