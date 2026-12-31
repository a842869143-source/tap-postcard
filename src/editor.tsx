import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Eye,
  ImagePlus,
  ImageUp,
  MousePointerClick,
  PencilLine,
  Plus,
  Redo2,
  Share2,
  ShieldCheck,
  Square,
  TriangleAlert,
  Trash2,
  Undo2,
} from 'lucide-preact'
import { CropDialog } from './crop-dialog.tsx'
import { coversTap, duplicateStep, EditHistory, planCovers } from './history.ts'
import type { TextField } from './history.ts'
import { flatten, loadDraftImage, pastedImages } from './images.ts'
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

interface MarkupProps {
  s: DraftStep
  change: (s: DraftStep) => void
  corner: Point | null
  setCorner: (p: Point | null) => void
  replace: () => void
  crop: (step: DraftStep) => void
  revision: number
  busy: boolean
}
function Markup({ s, change, corner, setCorner, replace, crop, revision, busy }: MarkupProps) {
  const t = useWords()
  const [cover, masking] = useState(false)
  const [cropping, setCropping] = useState(false)
  const [moving, paint] = useState<Point | null>(null)
  const [cursor, aim] = useState<Point>(s.point ?? { x: 0.5, y: 0.5 })
  const down = useRef<number | null>(null)
  const [keyboard, usingKeys] = useState(false)
  function clear() {
    down.current = null
    setCorner(null)
    paint(null)
    usingKeys(false)
    aim(s.point ?? { x: 0.5, y: 0.5 })
  }
  // Keep the selected tool and keyboard focus when undoing a completed gesture.
  useLayoutEffect(clear, [revision])
  function locate(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    return relativePoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
  }
  function choose(p: Point) {
    if (cover) {
      if (!corner) {
        aim(p)
        setCorner(p)
        return
      }
      const result = rectangle(corner, p)
      if (result.w < 0.007 || result.h < 0.007) return
      change({ ...s, masks: [...s.masks, result] })
    } else if (s.point?.x !== p.x || s.point.y !== p.y) change({ ...s, point: p })
    clear()
    aim(p)
  }
  function start(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (busy || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = locate(e)
    down.current = e.pointerId
    usingKeys(false)
    if (cover && !corner) setCorner(p)
    paint(p)
  }
  function end(e: JSX.TargetedPointerEvent<HTMLDivElement>) {
    if (down.current !== e.pointerId) return
    const p = locate(e)
    down.current = null
    paint(null)
    choose(p)
  }
  function key(e: JSX.TargetedKeyboardEvent<HTMLDivElement>) {
    if (busy || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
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
          class="crop-open"
          aria-haspopup="dialog"
          disabled={!!corner}
          title={
            corner
              ? t('请先完成遮挡', 'Finish the cover first')
              : t('裁剪这一步的截图', 'Crop this screenshot')
          }
          onClick={() => setCropping(true)}
        >
          <Crop />
          {t('裁剪', 'Crop')}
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
            : t('拖出方框，或依次点两个对角。', 'Drag or tap opposite corners.')
          : keyboard
            ? t(
                '方向键移动，按住 Shift 微调，回车确认。',
                'Arrows to move, Shift for fine adjustments, Enter to mark.',
              )
            : t('点一下标位置，按住拖动微调。', 'Tap to mark. Drag to adjust.')}
      </p>
      <div class="paint-area">
        <div
          class="paint"
          data-mask={cover}
          role="button"
          tabIndex={busy ? -1 : 0}
          aria-disabled={busy}
          aria-label={t(
            '标记截图，用方向键移动、回车确认',
            'Mark screenshot. Arrow keys to move, Enter to apply.',
          )}
          aria-describedby="paint-instruction"
          style={{ '--ratio': String(s.w / s.h) }}
          onPointerDown={start}
          onPointerMove={e => {
            if (down.current === e.pointerId) paint(locate(e))
          }}
          onPointerUp={end}
          onPointerCancel={clear}
          onLostPointerCapture={e => {
            if (down.current === e.pointerId) clear()
          }}
          onKeyDown={key}
          onBlur={() => {
            usingKeys(false)
            paint(null)
            // Do not commit a hidden cursor when returning here with Tab.
            aim(corner ?? s.point ?? { x: 0.5, y: 0.5 })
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
          {corner ? t('取消这次', 'Cancel') : t('撤销遮挡', 'Undo cover')}
        </button>
        <span class="small" aria-live="polite">
          {t('已遮挡 ' + s.masks.length + ' 处', s.masks.length + ' covered')}
        </span>
        <button class="icon-text blue" onClick={replace}>
          <ImageUp />
          {t('替换截图', 'Replace')}
        </button>
      </div>
      {cropping && (
        <CropDialog
          step={s}
          close={() => setCropping(false)}
          save={next => {
            setCropping(false)
            masking(false)
            crop(next)
          }}
        />
      )}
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
  const [edits] = useState(() => new EditHistory())
  const [corner, setCorner] = useState<Point | null>(null)
  const [feedback, report] = useState('')
  const [idx, select] = useState(0),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const [drag, dragging] = useState(false),
    [revision, rekey] = useState(0)
  const file = useRef<HTMLInputElement>(null)
  const focusMissing = useRef(false)
  const replace = useRef(false)
  const active = useRef(true)
  const steps = draft.steps,
    s = steps[idx],
    count = steps.length
  const missing = steps.findIndex(step => !ready(step))
  const completed = steps.filter(ready).length
  const covers = planCovers(draft, idx)
  const hasText = validText(s?.text, MAX_TEXT)
  const hiddenTaps = steps.map(coversTap)
  const hiddenTap = hiddenTaps[idx]
  const checkCount = hiddenTaps.filter(Boolean).length
  function stepLabel(step: DraftStep, index: number) {
    const label = t('第 ' + (index + 1) + ' 步，', 'Step ' + (index + 1) + ', ')
    if (hiddenTaps[index] && ready(step))
      return label + t('点位被遮挡，请检查', 'tap covered, please check')
    if (ready(step)) return label + t('已完成', 'complete')
    if (step.point) return label + t('待写提示', 'needs an instruction')
    if (validText(step.text, MAX_TEXT)) return label + t('待标位置', 'needs a tap')
    return label + t('待标位置和写提示', 'needs a tap and an instruction')
  }
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      edits.clear()
    }
  }, [])
  useLayoutEffect(() => {
    if (!focusMissing.current) return
    focusMissing.current = false
    document.querySelector<HTMLElement>(s?.point ? '.edit-form textarea' : '.creator .paint')?.focus()
  })
  function commit(next: Draft, index = idx, field?: TextField) {
    edits.record({ draft, index: idx }, { draft: next, index }, field)
    update(next)
    if (index !== idx || next.steps.length !== count) jump(index)
    report('')
    fail('')
  }
  function setStep(step: DraftStep, field?: TextField) {
    commit({ ...draft, steps: steps.map((v, i) => (i === idx ? step : v)) }, idx, field)
  }
  function applyCrop(step: DraftStep) {
    const lost = s?.point && !step.point
    if (lost) focusMissing.current = true
    setStep(step)
    rekey(revision + 1)
    report(
      lost
        ? t('原来的点击位置已裁掉，请重新标位置。', 'The tap was cropped out. Mark a new spot.')
        : t(
            '已裁剪这一步。请检查点击位置和遮挡。',
            'Cropped this step. Check the tap and privacy covers.',
          ),
    )
  }
  function restore(redo: boolean) {
    if (busy) return
    if (corner) {
      setCorner(null)
    } else {
      const state = redo ? edits.redo() : edits.undo()
      if (!state) return
      update(state.draft)
      if (state.index !== idx || state.draft.steps.length !== count) jump(state.index)
    }
    rekey(revision + 1)
    report('')
    fail('')
  }
  function unfinishedCover() {
    if (!corner) return false
    fail(
      t(
        '请先点对角完成遮挡，或点「取消这次」。',
        'Finish the cover by tapping the other corner, or choose Cancel.',
      ),
    )
    document.querySelector<HTMLElement>('.creator .paint')?.focus()
    return true
  }
  function add(replacing = false) {
    if (unfinishedCover()) return
    replace.current = replacing
    file.current?.click()
  }
  function jump(index: number) {
    if (unfinishedCover()) return
    edits.endInput()
    select(index)
    report('')
    fail('')
    if (window.innerWidth <= 800) window.scrollTo(0, 0)
  }
  async function files(items: File[], replacing = false, pasted = false) {
    if (busy || !items.length || unfinishedCover()) return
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
      const imports: DraftStep[] = []
      for (const item of items) {
        imports.push(await loadDraftImage(item))
        if (!active.current) return
      }
      if (replacing && s) {
        setStep({ ...imports[0]!, text: s.text })
        report(
          t(
            '已替换截图，请重新标位置和遮挡隐私。',
            'New screenshot. Mark the tap and cover private details again.',
          ),
        )
        rekey(revision + 1)
      } else {
        // Choosing new images from the empty screen starts a separate card.
        if (!count) edits.clear()
        commit({ ...draft, steps: [...steps, ...imports] }, count)
        if (pasted)
          report(
            t(
              '已粘贴 ' + imports.length + ' 张截图。请先遮住隐私。',
              'Pasted ' +
                imports.length +
                (imports.length === 1 ? ' screenshot.' : ' screenshots.') +
                ' Cover private details first.',
            ),
          )
      }
    } catch (e) {
      if (!active.current) return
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
      if (active.current) setBusy(false)
    }
  }
  useLayoutEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (busy || e.defaultPrevented || document.querySelector('dialog[open]')) return
      // A copied selection can include both text and an image. Pasting in a
      // text field should still insert the text, not unexpectedly add a step.
      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, [contenteditable]') &&
        e.clipboardData?.types.includes('text/plain')
      )
        return
      const list = pastedImages(e.clipboardData)
      if (list.length) {
        e.preventDefault()
        void files(list, false, true)
      }
    }
    const shortcut = (e: KeyboardEvent) => {
      if (
        busy ||
        e.defaultPrevented ||
        e.isComposing ||
        e.keyCode === 229 ||
        e.altKey ||
        !(e.metaKey || e.ctrlKey) ||
        (e.target instanceof Element &&
          e.target.closest('input, textarea, select, [contenteditable]')) ||
        document.querySelector('dialog[open]')
      )
        return
      const key = e.key.toLowerCase()
      if (key !== 'z' && !(key === 'y' && e.ctrlKey && !e.shiftKey)) return
      const redo = key === 'y' || e.shiftKey
      if (redo ? corner || !edits.canRedo : !corner && !edits.canUndo) return
      e.preventDefault()
      if (!e.repeat) restore(redo)
    }
    window.addEventListener('paste', paste)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('paste', paste)
      window.removeEventListener('keydown', shortcut)
    }
  })

  function move(delta: number) {
    const to = idx + delta
    const next = [...steps]
    if (!next[to] || !s || unfinishedCover()) return
    next[idx] = next[to]!
    next[to] = s
    commit({ ...draft, steps: next }, to)
  }
  function duplicate() {
    if (unfinishedCover()) return
    const next = duplicateStep(draft, idx)
    if (!next) return
    commit(next, idx + 1)
    report(
      t(
        '已复制第 ' + (idx + 1) + ' 步，可单独修改。',
        'Copied step ' + (idx + 1) + '. Edit the copy independently.',
      ),
    )
  }
  function applyCovers() {
    if (!covers || unfinishedCover()) return
    const list = covers.targets.map(i => i + 1).join(t('、', ', '))
    const scope = t('第 ' + list + ' 步', (covers.targets.length === 1 ? 'step ' : 'steps ') + list)
    if (
      !confirm(
        t(
          '把当前遮挡加到同尺寸的' +
            scope +
            '？已有的遮挡会保留。位置可能不同，请逐步检查隐私是否遮好、要点的位置是否可见。',
          'Add covers to matching ' +
            scope +
            '? Existing covers will stay. Content may have moved. Check private details and tap targets on each screen.',
        ),
      )
    )
      return
    commit(covers.draft)
    report(
      t(
        '已添加到' + scope + '。请逐步检查隐私和点击位置。',
        'Added covers to ' + scope + '. Check private details and tap targets on each step.',
      ),
    )
  }
  function remove() {
    if (unfinishedCover()) return
    if (
      !confirm(
        t(
          '从练习里移除这一步？手机里的原图不会被删。',
          'Remove this step from the draft? The original file is untouched.',
        ),
      )
    )
      return
    commit(
      { ...draft, title: count === 1 ? '' : draft.title, steps: steps.filter((_, i) => i !== idx) },
      Math.max(0, idx - 1),
    )
    rekey(revision + 1)
  }
  async function prepare(show: (l: Lesson) => void) {
    if (unfinishedCover()) return
    if (!validText(draft.title, MAX_TITLE)) {
      document.querySelector<HTMLInputElement>('.steps-bar input')?.focus()
      fail(t('请先写下练习名称。', 'Please enter a title.'))
      return
    }
    if (missing !== -1) {
      focusMissing.current = true
      jump(missing)
      fail(stepLabel(steps[missing]!, missing))
      return
    }
    setBusy(true)
    fail('')
    try {
      const lesson = await flatten(draft)
      if (active.current) show(lesson)
    } catch {
      if (active.current) fail(t('图片处理失败，请换小一点的图片再试。', 'Try a smaller image.'))
    } finally {
      if (active.current) setBusy(false)
    }
  }
  const historyActions = (
    <div class="history-actions" role="group" aria-label={t('编辑记录', 'Edit history')}>
      <button
        class="icon-text"
        disabled={busy || (!corner && !edits.canUndo)}
        aria-label={t('撤销', 'Undo')}
        aria-keyshortcuts="Control+Z Meta+Z"
        title={t('撤销', 'Undo') + ' (Ctrl / ⌘ Z)'}
        onClick={() => restore(false)}
      >
        <Undo2 />
        <span>{t('撤销', 'Undo')}</span>
      </button>
      <button
        class="icon-text"
        disabled={busy || !!corner || !edits.canRedo}
        aria-label={t('重做', 'Redo')}
        aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
        title={t('重做', 'Redo') + ' (Ctrl / ⌘ Shift Z)'}
        onClick={() => restore(true)}
      >
        <Redo2 />
        <span>{t('重做', 'Redo')}</span>
      </button>
    </div>
  )
  return (
    <section
      class="creator"
      onDragOver={e => {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) dragging(true)
      }}
      onDragLeave={e => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget))
          dragging(false)
      }}
      onDrop={e => {
        e.preventDefault()
        dragging(false)
        if (document.querySelector('dialog[open]')) return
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
          replace.current = false
          e.currentTarget.value = ''
        }}
      />
      {!s ? (
        <div class="arrival">
          {(edits.canUndo || edits.canRedo) && (
            <div class="empty-history">
              <span class="small">{t('编辑记录暂留在本页', 'History kept on this page')}</span>
              {historyActions}
              <button
                class="icon-text"
                disabled={busy}
                onClick={() => {
                  if (
                    !confirm(
                      t(
                        '清空记录后无法恢复之前的步骤。继续吗？',
                        'Clear history? Previous steps cannot be restored.',
                      ),
                    )
                  )
                    return
                  edits.clear()
                  rekey(revision + 1)
                }}
              >
                <Trash2 />
                {t('清空记录', 'Clear history')}
              </button>
            </div>
          )}
          <section class={'intake start-card ' + (drag ? 'drag' : '')}>
            <div class="intake-visual">
              <Stationery kind="create" />
            </div>
            <div class="intake-body">
              <h1>{t('做一张练习图', 'Make a practice card')}</h1>
              <div class="create-path">
                <span>
                  <ImagePlus />
                  {t('选截图', 'Choose')}
                </span>
                <ChevronRight />
                <span>
                  <MousePointerClick />
                  {t('标位置', 'Mark')}
                </span>
                <ChevronRight />
                <span>
                  <PencilLine />
                  {t('写提示', 'Write')}
                </span>
              </div>
              <p>
                {t(
                  '一步教一个动作，最多 5 步。同一张截图可以复制到下一步，遮挡也会一起保留。',
                  'Teach one tap at a time, up to 5 steps. Duplicate a step to reuse its screenshot and privacy covers.',
                )}
              </p>
              <button class="btn primary full" disabled={busy} onClick={() => add()}>
                <ImagePlus />
                {busy ? t('正在读取…', 'Reading…') : t('选择手机截图', 'Choose screenshots')}
              </button>
              <button class="btn soft full" disabled={busy} onClick={sample}>
                {t('没有截图？用示例试做', 'Try with sample pictures')}
              </button>
              <span class="small paste-help">
                {t('可多选、拖放或粘贴', 'Select, drop or paste')}
                <kbd>Ctrl / ⌘ + V</kbd>
                <span>{t('PNG、JPG、WebP', 'PNG, JPG, WebP')}</span>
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
        <fieldset disabled={busy} class={'edit-layout' + (drag ? ' drag' : '')}>
          <div class="steps-bar">
            <label>
              {t('练习名称', 'Title')}
              <input
                type="text"
                autoComplete="off"
                maxLength={MAX_TITLE}
                value={draft.title}
                placeholder={t('例如，发一张照片', 'e.g. Send a photo')}
                onInput={e => commit({ ...draft, title: e.currentTarget.value }, idx, 'title')}
                onBlur={() => edits.endInput()}
              />
            </label>
            <div class="step-tabs" role="group" aria-label={t('切换步骤', 'Choose a step')}>
              {steps.map((a, i) => (
                <button
                  key={i}
                  class={i === idx ? 'current' : ''}
                  aria-label={stepLabel(a, i)}
                  title={stepLabel(a, i)}
                  aria-current={i === idx ? 'step' : undefined}
                  onClick={() => jump(i)}
                >
                  <span>{i + 1}</span>
                  {hiddenTaps[i] ? <TriangleAlert class="tap-warning" /> : ready(a) && <Check />}
                </button>
              ))}
              {count < MAX_STEPS && (
                <button
                  class="add-step"
                  onClick={() => add()}
                  title={t('也可粘贴截图', 'Or paste a screenshot') + ' (Ctrl / ⌘ + V)'}
                >
                  <Plus />
                  {t('加一步', 'Add')}
                </button>
              )}
            </div>
          </div>
          <div class="edit-overview">
            <h1>{t('第 ' + (idx + 1) + ' 步', 'Step ' + (idx + 1))}</h1>
            <span
              class={'ready-count' + (completed === count && !checkCount ? ' complete' : '')}
              role="status"
            >
              {completed === count && !checkCount && <Check />}
              {checkCount
                ? t(
                    '待检查 ' + checkCount + ' 步',
                    'Check ' + checkCount + (checkCount === 1 ? ' step' : ' steps'),
                  )
                : t('已完成 ' + completed + '/' + count, completed + '/' + count + ' ready')}
            </span>
            {historyActions}
          </div>
          <Markup
            key={idx}
            s={s}
            change={setStep}
            crop={applyCrop}
            replace={() => add(true)}
            revision={revision}
            busy={busy}
            corner={corner}
            setCorner={p => {
              if (corner) fail('')
              setCorner(p)
            }}
          />
          <div class="edit-form">
            <label>
              {t('这一步怎么做？', 'What should they tap?')}
              <textarea
                key={idx + '-' + revision}
                rows={2}
                autoComplete="off"
                maxLength={MAX_TEXT}
                value={s.text}
                placeholder={t('例如，点右上角的「完成」', 'e.g. Tap Done in the top right')}
                onInput={e =>
                  setStep({ ...s, text: e.currentTarget.value.replace(/[\r\n]/g, ' ') }, 'text')
                }
                onBlur={() => edits.endInput()}
              />
            </label>
            <div class="step-tools">
              <span class={hiddenTap ? 'covered-tap' : s.point ? 'good' : ''} role="status">
                {s.point && !hiddenTap ? <Check /> : <MousePointerClick />}
                {hiddenTap
                  ? t('点位被遮挡', 'Tap covered')
                  : s.point
                    ? t('已标位置', 'Tap marked')
                    : t('待标位置', 'Mark a tap')}
              </span>
              <span class={hasText ? 'good' : ''}>
                {hasText ? <Check /> : <PencilLine />}
                {hasText ? t('已写提示', 'Text ready') : t('待写提示', 'Add text')}
              </span>
              <span class="text-count">
                {s.text.length}/{MAX_TEXT}
              </span>
            </div>
            <div class="step-move">
              <button
                class="icon-text blue duplicate-step"
                onClick={duplicate}
                disabled={count === MAX_STEPS}
                title={
                  count === MAX_STEPS
                    ? t('最多 5 步', 'Up to 5 steps')
                    : t('保留截图、遮挡、位置和提示', 'Keep the screenshot, covers, tap and text')
                }
              >
                <Copy />
                {t('复制这一步', 'Duplicate')}
              </button>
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
            {covers && (
              <button class="icon-text blue spread-covers" onClick={applyCovers}>
                <ShieldCheck />
                {t(
                  '把遮挡加到同尺寸的 ' + covers.targets.length + ' 步',
                  'Add covers to ' +
                    covers.targets.length +
                    (covers.targets.length === 1 ? ' matching step' : ' matching steps'),
                )}
              </button>
            )}
            <p role="status" class="edit-feedback">
              {feedback}
            </p>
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
                '请遮住头像、姓名和号码，避开付款、密码和验证码。离开制作页会清空撤销记录，刷新会清空草稿。',
                'Cover faces, names and numbers. Skip payments, passwords and codes. Leaving this editor clears undo history. Refreshing clears the draft.',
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
