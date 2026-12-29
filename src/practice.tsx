import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  EyeOff,
  ListChecks,
  CirclePlay,
  Heart,
  ImagePlus,
  MessageCircle,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Volume2,
} from 'lucide-preact'
import type { JSX } from 'preact'
import { relativePoint } from './model.ts'
import { accepts, wrongSpot } from './targets.ts'
import type { Lang, Lesson, Step, Topic } from './model.ts'
import { Dialog, useWords } from './ui.tsx'
import { Badge } from './artwork.tsx'
import { Watch } from './watch.tsx'
import { CloseUp, Review } from './review.tsx'

function speech(phrase: string, lang: Lang, fallback: () => void) {
  try {
    const synth = window.speechSynthesis
    const voice = synth.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(lang))
    // No implicit fallback to a network synthesizer for personal instructions.
    if (!voice) {
      fallback()
      return
    }
    synth.cancel()
    const request = new SpeechSynthesisUtterance(phrase)
    request.voice = voice
    request.lang = voice.lang
    request.rate = 0.84
    request.onerror = e => {
      if (!['interrupted', 'canceled'].includes(e.error)) fallback()
    }
    synth.speak(request)
  } catch {
    fallback()
  }
}

function Ask({ step, n, close }: { step?: Step; n: number; close: () => void }) {
  const t = useWords()
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  // Do not quote untrusted or private captions in outgoing help requests.
  const text = step
    ? t(
        '我练到第 ' +
          n +
          ' 步了。「' +
          step.text +
          '」这一步，我手机上的画面不一样。方便时能帮我看看吗？',
        'I reached step ' +
          n +
          ' (“' +
          step.text +
          '”). My screen looks different. Can we try it together sometime?',
      )
    : t(
        '我练到第 ' + n + ' 步了。我的手机看起来不一样，方便时能帮我看看吗？',
        'My screen looks different at step ' + n + '. Can we try it together sometime?',
      )
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      input.current?.select()
    }
  }
  return (
    <Dialog title={t('问问家人', 'Ask someone')} close={close}>
      <div class="prose">
        <p>
          {t(
            '把下面这句话发给家人就好，不用发手机截图。',
            'Send this message to someone you trust. No screenshot needed.',
          )}
        </p>
        <textarea
          class="manual"
          ref={input}
          readOnly
          rows={5}
          aria-label={t('求助内容', 'Message')}
          value={text}
        />
        <button class="btn full primary" onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? t('已复制', 'Copied') : t('复制这句话', 'Copy message')}
        </button>
      </div>
    </Dialog>
  )
}

interface Props {
  lesson: Lesson
  share: (lesson?: Lesson) => void
  watching: boolean
  blocked: boolean
  watch: (active: boolean) => void
  home: () => void
  remix: () => void
  preview: boolean
  onFinish: (topic: Topic) => void
}

export function Practice({
  lesson,
  share,
  home,
  remix,
  preview,
  onFinish,
  watching,
  watch,
  blocked,
}: Props) {
  const t = useWords()
  const all = lesson.steps.map((_, i) => i)
  const [order, setOrder] = useState(all),
    [at, move] = useState(0),
    [free, independent] = useState(false)
  const [tricky, mark] = useState<number[]>([]),
    [miss, setMiss] = useState(0)
  const [zoom, magnify] = useState(false),
    [ask, setAsk] = useState(false)
  const [reviewing, review] = useState(false)
  const [spoken, fallback] = useState(false)
  const [success, flash] = useState(false)
  const [revealed, reveal] = useState(false)
  const [context, explain] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const n = order[at],
    step = n === undefined ? null : lesson.steps[n]!
  const guided = !free || revealed
  const complete = at >= order.length
  const description = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    window.speechSynthesis?.getVoices()
    return () => {
      window.speechSynthesis?.cancel()
      clearTimeout(timer.current)
    }
  }, [])
  useLayoutEffect(() => {
    if (at === 0 || complete || watching) window.scrollTo(0, 0)
    description.current?.focus({ preventScroll: true })
  }, [at, complete, free, watching])
  function openWatch() {
    if (success) return
    window.speechSynthesis?.cancel()
    watch(true)
  }

  function reset(index: number) {
    clearTimeout(timer.current)
    window.speechSynthesis?.cancel()
    if (index === order.length && order.length === all.length && lesson.topic && !preview)
      onFinish(lesson.topic)
    move(index)
    setMiss(0)
    explain('')
    magnify(false)
    flash(false)
    fallback(false)
    reveal(false)
  }
  function tryAgain(indices: number[], solo: boolean) {
    review(false)
    setOrder(indices)
    mark([])
    independent(solo)
    reset(0)
  }
  function remember() {
    if (n !== undefined && !tricky.includes(n)) mark([...tricky, n])
  }
  function yes() {
    if (success) return
    magnify(false)
    flash(true)
    timer.current = window.setTimeout(() => reset(at + 1), 360)
  }
  function tap(e: JSX.TargetedMouseEvent<HTMLButtonElement>) {
    if (!step || success) return
    const r = e.currentTarget.getBoundingClientRect()
    const p = relativePoint(e.clientX, e.clientY, r)
    if (e.detail === 0 || accepts(lesson, n!, p, { w: r.width, h: r.height })) yes()
    else {
      const detail = wrongSpot(lesson, n!, p)
      explain(detail ? t(detail[0]!, detail[1]!) : '')
      remember()
      setMiss(miss + 1)
      if (miss >= 1) reveal(true)
    }
  }

  if (watching)
    return (
      <Watch
        lesson={lesson}
        from={n ?? 0}
        blocked={blocked}
        practice={() => {
          if (complete) tryAgain(all, false)
          watch(false)
        }}
      />
    )
  if (complete || !step)
    return (
      <section class="narrow finish" data-topic={lesson.topic}>
        <div class="panel">
          <div class="celebrate">
            {lesson.topic ? <Badge id={lesson.topic} /> : <Heart />}
            <CheckCircle2 />
          </div>
          <h1 tabIndex={-1} ref={description}>
            {t('这一遍练完了！', 'You did it!')}
          </h1>
          <p>
            {t(
              '刚才只在图片上练习，手机里没有发生任何操作。',
              'That was practice. No real actions were taken on your phone.',
            )}
          </p>
          {tricky.length > 0 && (
            <button
              class="btn full primary"
              onClick={() =>
                tryAgain(
                  [...tricky].sort((a, b) => a - b),
                  true,
                )
              }
            >
              <RotateCcw />
              {t(
                '只练刚才卡住的 ' + tricky.length + ' 步',
                'Retry ' + tricky.length + ' tricky ' + (tricky.length === 1 ? 'step' : 'steps'),
              )}
            </button>
          )}
          <button
            class={'btn full ' + (!tricky.length ? 'primary' : 'outline')}
            onClick={() => tryAgain(all, order.length === all.length && !free)}
          >
            {free || order.length < all.length ? <RotateCcw /> : <EyeOff />}
            {order.length < all.length
              ? t('从头练全部步骤', 'Practice all steps')
              : free
                ? t('看提示再练一遍', 'Try with hints')
                : t('关掉提示，自己找', 'Try without circles')}
          </button>
          {lesson.steps.length > 1 && (
            <button class="btn soft full choose-steps" onClick={() => review(true)}>
              <ListChecks />
              {t('挑几步复习', 'Choose steps to review')}
            </button>
          )}
          <button class="btn outline full" onClick={() => share()}>
            <Share2 />
            {preview ? t('检查并分享', 'Review & share') : t('分享这份练习', 'Share practice')}
          </button>
          <div class="finish-extras">
            <button class="text-btn" onClick={openWatch}>
              <CirclePlay />
              {t('回看完整演示', 'Watch the full demo')}
            </button>
            <button class="text-btn" onClick={remix}>
              <ImagePlus />
              {preview ? t('返回修改', 'Back to editing') : t('用这份练习改一张', 'Adapt this card')}
            </button>
          </div>
          {!preview && (
            <button class="text-btn home-again" onClick={home}>
              {t('回首页换个练习', 'Choose another task')}
            </button>
          )}
        </div>
        {reviewing && (
          <Review
            lesson={lesson}
            tricky={tricky}
            close={() => review(false)}
            practice={indices => tryAgain(indices, true)}
            card={value => {
              review(false)
              share(value)
            }}
          />
        )}
      </section>
    )

  const hint =
    step.point.y < 0.34
      ? t('上方', 'top')
      : step.point.y > 0.66
        ? t('下方', 'bottom')
        : t('中间', 'middle')
  const spot = step.point.x < 0.34 ? t('左', ' left') : step.point.x > 0.66 ? t('右', ' right') : ''
  const feedback = success
    ? t('点对了！', 'That’s it!')
    : miss
      ? context || t('没关系，看看', 'Try the ') + t(spot + hint, hint + spot) + t('。', '.')
      : guided
        ? t('点一下图片里圈出的位置。', 'Tap the circled spot in the picture.')
        : t('自己找一找，随时可以看提示。', 'Find it yourself. You can ask for a hint.')
  return (
    <section class="practice" data-topic={lesson.topic} data-step={n}>
      <div class="practice-copy">
        <div class="practice-label">
          <span class="practice-title">
            {lesson.topic && <Badge id={lesson.topic} />}
            <span dir="auto">{lesson.title}</span>
          </span>
          <span class="count">
            {t('第 ', 'Step ')}
            {at + 1} / {order.length}
            {t(' 步', '')}
          </span>
        </div>
        <div class="track" aria-hidden="true">
          {order.map((num, i) => (
            <span key={num} class={i < at ? 'completed' : i === at ? 'filled' : ''} />
          ))}
        </div>
        <div class="instruction">
          <h1 ref={description} lang={lesson.lang} dir="auto" tabIndex={-1}>
            {step.text}
          </h1>
          <button
            class="speak round"
            aria-label={t('读给我听', 'Read aloud')}
            title={t('读给我听', 'Read aloud')}
            onClick={() => speech(step.text, lesson.lang, () => fallback(true))}
          >
            <Volume2 />
          </button>
        </div>
        <p class={'feedback ' + (miss ? 'try ' : '') + (success ? 'good' : '')} role="status">
          {(success || guided) && (
            <span class="feedback-mark" aria-hidden="true">
              {success ? <Check /> : null}
            </span>
          )}
          <span>{feedback}</span>
        </p>
        {spoken && (
          <p role="alert" class="speech-note">
            {t('没有找到本机语音，可用「放大看」。', 'No on-device voice. Try Zoom in.')}
          </p>
        )}
        <div class="controls">
          <button class="btn outline" disabled={at === 0 || success} onClick={() => reset(at - 1)}>
            <ChevronLeft />
            {t('上一步', 'Back')}
          </button>
          <button
            class="btn soft"
            disabled={success}
            onClick={() => {
              remember()
              reveal(true)
              magnify(true)
            }}
          >
            <Search />
            {t('放大看', 'Zoom in')}
          </button>
        </div>
        <div class="fine-actions">
          <button class="icon-text see-demo" disabled={success} onClick={openWatch}>
            <CirclePlay />
            {t('看演示', 'Demo')}
          </button>
          <button
            class="icon-text"
            onClick={() => {
              independent(!free)
              reveal(false)
              setMiss(0)
            }}
          >
            <EyeOff />
            {free ? t('打开提示', 'Show circles') : t('自己找', 'Hide circles')}
          </button>
          <button
            class="icon-text"
            onClick={() => {
              remember()
              setAsk(true)
            }}
          >
            <MessageCircle />
            {t('问家人', 'Ask for help')}
          </button>
        </div>
        <p class="safe small">
          <ShieldCheck />
          {t('这里只是图片，点错也没关系。', 'These are just pictures. Tap freely.')}
        </p>
      </div>
      <div class="practice-phone" style={{ '--ratio': String(step.w / step.h) }}>
        <button
          class={'screen ' + (success ? 'success' : '')}
          aria-label={step.text}
          onClick={tap}
          key={n}
        >
          <img src={step.src} width={step.w} height={step.h} alt="" draggable={false} />
          {(guided || success) && (
            <span
              aria-hidden="true"
              class="ring"
              style={{ left: step.point.x * 100 + '%', top: step.point.y * 100 + '%' }}
            >
              {success && <Check />}
            </span>
          )}
        </button>
      </div>
      {zoom && (
        <Dialog title={t('这里放大了', 'A closer look')} close={() => magnify(false)}>
          <div class="prose zoomed">
            <p dir="auto">{step.text}</p>
            <div class="lens">
              <CloseUp step={step} />
            </div>
            <button class="btn primary full" onClick={() => magnify(false)}>
              {t('看清了，回去点', 'Got it. Let me try')}
            </button>
            <button class="text-btn" onClick={yes}>
              {t('帮我点这一步', 'Do this step for me')}
              <ChevronRight />
            </button>
          </div>
        </Dialog>
      )}
      {ask && <Ask step={lesson.topic ? step : undefined} n={n! + 1} close={() => setAsk(false)} />}
    </section>
  )
}
