import { titles } from './lessons.ts'
import { cueStyle } from './cues.ts'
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
import { publicLink, relativePoint } from './model.ts'
import { accepts, wrongSpot } from './targets.ts'
import { fromDetail } from './rehearsal.ts'
import type { Lang, Lesson, Topic, Bookmark } from './model.ts'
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

function Ask({ lesson, n, close }: { lesson: Lesson; n: number; close: () => void }) {
  const t = useWords()
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  // Do not quote untrusted or private captions in outgoing help requests.
  const step = lesson.topic && lesson.steps[n - 1]
  const text =
    step && lesson.topic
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
        ) +
        '\n' +
        publicLink(lesson.topic, lesson.lang, location) +
        '/watch/' +
        n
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
          {step
            ? t(
                '复制后发给家人。链接会停在这一步，不需要发截图。',
                'Copy this message for someone you trust. The link pauses at this step. No screenshot needed.',
              )
            : t(
                '把下面这句话发给家人就好，不用发手机截图。',
                'Send this message to someone you trust. No screenshot needed.',
              )}
        </p>
        <textarea
          class="manual"
          ref={input}
          readOnly
          rows={step ? 6 : 4}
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

const outcomes: Record<Topic, [string, string]> = {
  photo: ['你找到了「发送」。照片还在原处，没有发给任何人。', 'You found Send. No photo was shared.'],
  call: ['你找到了「发起视频」。没有拨出电话。', 'You found Start video. No call was made.'],
  type: [
    '你练会了怎样选大字。手机的字号没有改变。',
    'You picked large text in the picture. Your phone’s text size is unchanged.',
  ],
  alarm: [
    '练习里选的是早上 7 点。手机上没有新闹钟。',
    'You chose 7 am in the picture. No alarm was set.',
  ],
  weather: [
    '图中的预报是明天下午有雨。出门前记得再查当地天气。',
    'The example shows rain tomorrow afternoon. Check your local forecast before you go.',
  ],
  bus: [
    '图里的 12 路车还有 2 站到书店站。练习没有使用你的位置。',
    'In the picture, Bus 12 is two stops from Bookshop. Your location stayed private.',
  ],
  camera: [
    '你找到了刚拍的照片。练习没有打开手机相机。',
    'You found the photo preview. Your camera stayed off.',
  ],
  favorite: [
    '你找到了「我的收藏」。手机相册没有改变。',
    'You found Favorites. Nothing changed in your photo library.',
  ],
}

interface Props {
  next?: Topic
  start: (id: Topic) => void
  lesson: Lesson
  share: (lesson?: Lesson) => void
  watching: boolean
  watchAt?: number
  blocked: boolean
  watch: (active: boolean) => void
  home: () => void
  remix: () => void
  preview: boolean
  onFinish: (topic: Topic) => void
  resume?: Bookmark
  onPosition: (bookmark: Bookmark) => void
}

export function Practice({
  next,
  start,
  lesson,
  share,
  home,
  remix,
  preview,
  onFinish,
  onPosition,
  resume,
  watching,
  watchAt,
  watch,
  blocked,
}: Props) {
  const t = useWords()
  const all = lesson.steps.map((_, i) => i)
  const [order, setOrder] = useState(all),
    [at, move] = useState(resume?.at ?? 0),
    [free, independent] = useState(resume?.free ?? false)
  const [tricky, mark] = useState<number[]>(resume?.tricky ?? []),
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

  // A demo or a filtered review must never advance or replace a full run.
  useLayoutEffect(() => {
    if (watching || complete || preview || !lesson.topic || order.length !== all.length) return
    // Credit a correct tap synchronously. The short confirmation animation
    // must not lose progress if the learner goes home right away.
    const next = at + (success ? 1 : 0)
    if (next === order.length) onFinish(lesson.topic)
    else onPosition({ topic: lesson.topic, at: next, free, tricky })
  }, [
    lesson.topic,
    watching,
    complete,
    preview,
    order.length,
    all.length,
    at,
    free,
    tricky,
    success,
    onPosition,
    onFinish,
  ])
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
  function tap(e: JSX.TargetedMouseEvent<HTMLButtonElement>, enlarged = false) {
    if (!step || success) return
    const surface = enlarged ? e.currentTarget.querySelector('.lens-inner')! : e.currentTarget
    const r = surface.getBoundingClientRect()
    const point = relativePoint(e.clientX, e.clientY, r)
    const size = { w: r.width, h: r.height }
    const { p, display } = enlarged ? fromDetail(step, point, size) : { p: point, display: size }
    if (e.detail === 0 || accepts(lesson, n!, p, display)) yes()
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
        key={watchAt ?? 'all'}
        lesson={lesson}
        from={watchAt ?? n ?? 0}
        practiceAt={complete ? 0 : at}
        paused={watchAt !== undefined}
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
            {lesson.topic && order.length === all.length
              ? t(...outcomes[lesson.topic])
              : t(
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
          {!preview &&
            (next && order.length === all.length ? (
              <button class="next-topic" onClick={() => start(next)}>
                <Badge id={next} />
                <span>
                  <small>{t('接着练', 'Up next')}</small>
                  {t(...titles[next])}
                </span>
                <ChevronRight />
              </button>
            ) : (
              <button class="text-btn home-again" onClick={home}>
                {t('回首页换个练习', 'Choose another task')}
              </button>
            ))}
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
  const readAloud = () => {
    fallback(false)
    // Do not send private captions to a remote voice. A wrong tap may have
    // an explanation in the interface language, distinct from the card's.
    const phrase = miss && lesson.topic ? feedback : step.text
    speech(phrase, lesson.lang, () => fallback(true))
  }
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
            onClick={readAloud}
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
          <button class="btn soft" disabled={success} onClick={() => magnify(true)}>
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
            disabled={success}
            onClick={() => {
              independent(!free)
              explain('')
              reveal(false)
              setMiss(0)
            }}
          >
            <EyeOff />
            {free ? t('打开提示', 'Show circles') : t('自己找', 'Hide circles')}
          </button>
          <button
            class="icon-text"
            disabled={success}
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
          onClick={e => tap(e)}
          key={n}
        >
          <img src={step.src} width={step.w} height={step.h} alt="" draggable={false} />
          {(guided || success) && (
            <span
              aria-hidden="true"
              class="ring"
              style={{
                ...cueStyle(step),
                left: step.point.x * 100 + '%',
                top: step.point.y * 100 + '%',
              }}
            >
              {success && <Check />}
            </span>
          )}
        </button>
      </div>
      {zoom && (
        <Dialog title={t('放大后也能点', 'Tap the close-up')} close={() => magnify(false)}>
          <div class="prose zoomed" data-topic={lesson.topic} data-step={n}>
            <div class="lens-heading">
              <p dir="auto" lang={lesson.lang}>
                {step.text}
              </p>
              <button class="round" aria-label={t('读给我听', 'Read aloud')} onClick={readAloud}>
                <Volume2 />
              </button>
            </div>
            <p role="status" class={'lens-help' + (miss ? ' missed' : '')}>
              {miss && context
                ? context
                : miss
                  ? t('再试一次，点大图里的圈。', 'Try the circled spot again.')
                  : t('直接点下面大图里的圈。', 'Tap the circle in this picture.')}
            </p>
            <button
              class="lens"
              aria-label={t('在放大图上点这一步', 'Try this step in the close-up')}
              onClick={e => tap(e, true)}
            >
              <CloseUp step={step} />
            </button>
            {spoken && (
              <p class="small" role="alert">
                {t('这台设备没有可用的本机语音。', 'No on-device voice available.')}
              </p>
            )}
            <button class="btn soft full" onClick={() => magnify(false)}>
              {t('回到原图', 'Back to the picture')}
            </button>
            <button
              class="text-btn"
              onClick={() => {
                remember()
                yes()
              }}
            >
              {t('帮我点这一步', 'Do this step for me')}
              <ChevronRight />
            </button>
          </div>
        </Dialog>
      )}
      {ask && <Ask lesson={lesson} n={n! + 1} close={() => setAsk(false)} />}
    </section>
  )
}
