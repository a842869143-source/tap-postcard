import { Check, ChevronLeft, Printer, ShieldCheck } from 'lucide-preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Dialog, useWords } from './ui.tsx'
import { detailCrop } from './rehearsal.ts'
import { Code } from './qrcode.tsx'
import { clamp, publicLink } from './model.ts'
import type { Lesson, Point, Step } from './model.ts'
import icon from '../art/icon.svg'

// Foreground strokes survive printing with backgrounds disabled. The white
// keyline keeps the same mark visible on both light and dark screenshots.
function Spot({ x, y, outline }: Point & { outline?: { w: number; h: number } }) {
  if (outline) {
    const width = 100 * outline.w,
      height = 70 * outline.h
    return (
      <svg
        aria-hidden="true"
        class="guide-spot control-spot"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          left: x * 100 + '%',
          top: y * 100 + '%',
          width: width + '%',
          height: outline.h * 100 + '%',
        }}
        fill="none"
      >
        {['white', 'currentColor'].map((color, i) => (
          <rect
            key={color}
            x="1.6"
            y="1.6"
            width={width - 3.2}
            height={height - 3.2}
            rx={Math.min(width, height) / 2 - 1.6}
            stroke={color}
            stroke-width={i === 0 ? 3.3 : 1.75}
          />
        ))}
      </svg>
    )
  }
  return (
    <svg
      class="guide-spot"
      viewBox="0 0 100 100"
      style={{ left: x * 100 + '%', top: y * 100 + '%' }}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="43" stroke="white" stroke-width="13" />
      <circle cx="50" cy="50" r="43" stroke="currentColor" stroke-width="7" />
    </svg>
  )
}

function Screens({ step, zh }: { step: Step; zh: boolean }) {
  const col = step.point.x < 0.34 ? 0 : step.point.x > 0.66 ? 2 : 1
  const row = step.point.y < 0.34 ? 0 : step.point.y > 0.66 ? 2 : 1
  const position = row * 3 + col
  const label = zh
    ? '点按位置在屏幕' +
      ['左上方', '上方', '右上方', '左侧', '中间', '右侧', '左下方', '下方', '右下方'][position]
    : 'Tap location, ' +
      [
        'top left',
        'top center',
        'top right',
        'middle left',
        'center',
        'middle right',
        'bottom left',
        'bottom center',
        'bottom right',
      ][position]
  // Keep the rehearsal zoom, but leave more room below the icon and toward
  // the middle of the screen for labels. Anchor the mark to the original tap.
  const { w, h } = detailCrop(step, 10, 7)
  const x = step.point.x * step.w
  const y = step.point.y * step.h
  const left = clamp(x - w * (step.cue ? 0.5 : 0.4 + col * 0.1), 0, step.w - w)
  const top = clamp(y - h * (step.cue?.labelBelow ? 0.385 : 0.5), 0, step.h - h)
  return (
    <div class="guide-screens" role="img" aria-label={label}>
      <div class="guide-whole" style={{ '--ratio': step.w / step.h }}>
        <img src={step.src} alt="" width={step.w} height={step.h} />
        <Spot {...step.point} />
      </div>
      <div class="guide-detail">
        <img
          src={step.src}
          alt=""
          style={{
            left: (-left / w) * 100 + '%',
            top: (-top / h) * 100 + '%',
            width: (step.w / w) * 100 + '%',
          }}
        />
        <Spot
          x={(x - left) / w}
          y={(y - top) / h}
          outline={step.cue && { w: (step.w * step.cue.w) / w, h: (step.h * step.cue.h) / h }}
        />
      </div>
    </div>
  )
}

function Paper({ lesson, page }: { lesson: Lesson; page?: number }) {
  const titleId = 'guide-title' + (page === undefined ? '' : '-' + page)
  const link = lesson.topic ? publicLink(lesson.topic, lesson.lang, location) : ''
  const zh = lesson.lang === 'zh'
  const count = lesson.steps.length
  return (
    <article
      class={'guide-paper' + (count <= 2 ? ' guide-short' : '')}
      data-testid="guide-paper"
      data-steps={count}
      lang={lesson.lang}
      aria-labelledby={titleId}
    >
      <div class={'guide-heading' + (link ? ' with-code' : '')}>
        {link && (
          <a class="guide-link" href={link} target="_blank" rel="noopener noreferrer">
            <Code url={link} />
            <span>{zh ? '扫码或点击练习' : 'Scan or tap to try'}</span>
          </a>
        )}
        <div class="guide-brand">
          <img src={icon} alt="" width="32" height="32" />
          {zh ? '放心点 · 手机操作指南' : 'TapPostcard · Phone guide'}
          <span>{zh ? '共 ' + count + ' 步' : count + (count === 1 ? ' step' : ' steps')}</span>
        </div>
        <h3 id={titleId} dir="auto">
          {lesson.title}
        </h3>
        <p>
          {zh
            ? '看小图找位置，看大图认按钮。每练完一步，就在方框里打个勾。'
            : 'Find the spot on the small screen. Check the close-up and tick each step as you go.'}
        </p>
      </div>
      <ol class="guide-list" role="list">
        {lesson.steps.map((step, i) => (
          <li key={i}>
            <span class="guide-number" aria-hidden="true">
              {i + 1}
            </span>
            <strong dir="auto" class={step.text.length > 34 ? 'guide-long' : ''}>
              {step.text}
            </strong>
            <Screens step={step} zh={zh} />
            <label class="guide-check">
              <input
                type="checkbox"
                aria-label={zh ? '第 ' + (i + 1) + ' 步已练习' : 'Practiced step ' + (i + 1)}
              />
              <span aria-hidden="true">
                <Check />
              </span>
            </label>
          </li>
        ))}
      </ol>
      {count <= 2 && <div class="guide-notes">{zh ? '我的笔记' : 'My notes'}</div>}
      <p class="guide-reminder">
        <ShieldCheck aria-hidden="true" />
        {zh
          ? '如果手机画面不一样，先停下来，和家人一起看看。'
          : 'If your screen looks different, pause and ask someone you trust.'}
      </p>
    </article>
  )
}

export function Guide({
  plan,
  lesson,
  back,
  close,
}: {
  plan?: boolean
  lesson: Lesson | Lesson[]
  back: () => void
  close: () => void
}) {
  const t = useWords()
  const collection = Array.isArray(lesson)
  const preview = useRef<HTMLDivElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const [images, setImages] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [printError, setPrintError] = useState(false)
  useLayoutEffect(() => {
    let active = true
    document.body.classList.add('guide-active')
    backButton.current?.focus({ preventScroll: true })
    const pictures = Array.from(preview.current!.querySelectorAll('img'))
    Promise.all(pictures.map(img => img.decode())).then(
      () => active && setImages('ready'),
      () => active && setImages('failed'),
    )
    return () => {
      active = false
      document.body.classList.remove('guide-active')
    }
  }, [lesson])

  function print() {
    setPrintError(false)
    try {
      window.print()
    } catch {
      setPrintError(true)
    }
  }

  return (
    <Dialog
      title={
        plan
          ? t('课单步骤图', 'Plan guides')
          : collection
            ? t('四页步骤图', 'Four step guides')
            : t('一页操作指南', 'One-page guide')
      }
      wide
      close={close}
    >
      <div
        class="guide-preview"
        role="region"
        aria-label={t('指南预览', 'Guide preview')}
        tabIndex={0}
        ref={preview}
      >
        {collection ? (
          lesson.map((item, i) => <Paper lesson={item} page={i} key={item.topic} />)
        ) : (
          <Paper lesson={lesson} />
        )}
      </div>
      <div class="guide-controls">
        <button class="icon-text blue" data-testid="guide-back" onClick={back} ref={backButton}>
          <ChevronLeft />
          {plan
            ? t('回课单', 'Back to plan')
            : collection
              ? t('回练习单', 'Back to sheet')
              : t('返回分享', 'Back to sharing')}
        </button>
        <button
          class="btn primary"
          data-testid="guide-print"
          onClick={print}
          disabled={images !== 'ready'}
        >
          <Printer />
          {t('打印或存为 PDF', 'Print or save PDF')}
        </button>
        <p class="small" role="status">
          {images === 'failed'
            ? t('图片未能加载，请返回重试。', 'Images could not load. Go back and try again.')
            : printError
              ? t('请从浏览器菜单选择「打印」。', 'Choose Print from your browser menu.')
              : t(
                  '请选 A4 纵向，关闭页眉和页脚。',
                  'Choose A4 portrait and turn off headers and footers.',
                )}
        </p>
      </div>
    </Dialog>
  )
}
