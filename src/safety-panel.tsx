import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CirclePause,
  Package,
  Phone,
  MessageCircle,
  Monitor,
  Printer,
  RotateCcw,
  Volume2,
} from 'lucide-preact'
import type { Lang } from './model.ts'
import { publicLink } from './model.ts'
import { Patch } from './artwork.tsx'
import { Back, useWords } from './ui.tsx'
import { speech } from './speech.ts'
import { Code } from './qrcode.tsx'
import teatime from '../art/teatime.webp'
import { situations, answerOrder } from './safety.ts'

const symbols = { parcel: Package, family: MessageCircle, code: Phone, screen: Monitor }
const all = situations.map((_, i) => i)

type Props = { lang: Lang; home: () => void; share: ComponentChildren }

export function Safety({ lang, home, share }: Props) {
  const t = useWords()
  const [order, setOrder] = useState(all)
  const [at, go] = useState(0)
  const [round, change] = useState(0)
  const [mistakes, record] = useState<number[]>([])
  const [answer, choose] = useState<'safer' | 'risky' | null>(null)
  const [silent, warn] = useState(false)
  const [tips, showTips] = useState(false)
  const [printing, setPrinting] = useState(false)
  useLayoutEffect(() => {
    const before = () => setPrinting(true)
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  const reply = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const index = order[at]
  const scene = index === undefined ? undefined : situations[index]
  const complete = !scene || tips || printing
  const Icon = scene && symbols[scene.id]
  const correct = answer === 'safer'

  useLayoutEffect(() => {
    warn(false)
    window.speechSynthesis?.getVoices()
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    return () => window.speechSynthesis?.cancel()
  }, [at, lang, round, tips])
  useLayoutEffect(() => {
    const panel = reply.current
    if (!panel || !answer || tips) return
    // Keep the response and the next action together without moving the
    // initial question out of view on a large screen.
    const bottom = panel.getBoundingClientRect().bottom
    if (bottom > window.innerHeight - 14) window.scrollBy(0, bottom - window.innerHeight + 14)
  }, [answer, tips])
  function again(items: number[]) {
    showTips(false)
    setOrder(items)
    go(0)
    record([])
    choose(null)
    change(round + 1)
    warn(false)
  }
  function select(value: 'safer' | 'risky') {
    window.speechSynthesis?.cancel()
    choose(value)
    if (index !== undefined && value === 'risky' && !mistakes.includes(index))
      record([...mistakes, index])
  }
  function read() {
    if (scene && index !== undefined) {
      const options = answerOrder(index, round).map(k => t(...scene[k]))
      const sentence = answer
        ? t(...scene.why)
        : [t(...scene.from), t(...scene.request), ...options].join(t('。', '. '))
      warn(false)
      speech(sentence, lang, () => warn(true))
    }
  }
  return (
    <section class="safety-wrap">
      <div class="safety-top">
        <Back action={home} />
        {!complete && (
          <button class="icon-text view-reminders" onClick={() => showTips(true)}>
            {t('提醒单', 'Tips')}
          </button>
        )}
        {share}
      </div>
      <div class="safety-title">
        <Patch name="safety" />
        <div>
          <h1 tabIndex={-1} ref={heading}>
            {complete ? t('四句防骗提醒', 'Four things to remember') : t('防骗练习', 'Scam safety')}
          </h1>
          <p>
            {complete
              ? t(
                  '拿不准时，停下来，和信任的人商量。',
                  'When in doubt, stop and talk to someone you trust.',
                )
              : t(
                  '在模拟消息里练判断，不会操作手机。',
                  'Practice on pretend messages. Nothing is sent.',
                )}
          </p>
        </div>
        <img class="tea-art" src={teatime} alt="" width="600" height="400" />
      </div>
      {!complete && scene && Icon && index !== undefined ? (
        <div class="safety-exercise" data-scene={scene.id} data-answer={answer ?? ''}>
          <div class="safety-message">
            <div class="safety-source">
              <span>
                <Icon />
                {t(...scene.from)}
              </span>
              <span>
                {at + 1} / {order.length}
              </span>
            </div>
            <p class="safety-script">{t(...scene.request)}</p>
            <button class="icon-text read-safety" onClick={read}>
              <Volume2 />
              {answer ? t('听解答', 'Hear why') : t('读给我听', 'Read aloud')}
            </button>
            {silent && (
              <p role="status" class="small">
                {t(
                  '没有可用的本机语音，请看上面的文字。',
                  'No local voice is available. Use the text above.',
                )}
              </p>
            )}
          </div>
          <div class="safety-choices" ref={reply}>
            <h2>{t('你会怎么做？', 'What would you do?')}</h2>
            {answerOrder(index, round).map(k => (
              <button
                key={k}
                class="safety-pick"
                data-choice={k}
                aria-pressed={answer === k}
                aria-disabled={correct}
                onClick={() => {
                  if (!correct) select(k)
                }}
              >
                <span>{t(...scene[k])}</span>
                {answer === k && (correct ? <CheckCircle2 /> : <CirclePause />)}
              </button>
            ))}
            <div role="status" class="safety-feedback">
              {answer && (
                <div class={correct ? 'clear' : 'pause'}>
                  <strong>
                    {correct
                      ? t('这样更稳妥', 'A safer choice')
                      : t('先停一下，再选一次', 'Pause and try again')}
                  </strong>
                  <p>{t(...scene.why)}</p>
                </div>
              )}
            </div>
            {correct && (
              <button
                class="btn primary full safety-next"
                onClick={() => {
                  choose(null)
                  go(at + 1)
                  warn(false)
                }}
              >
                {at + 1 === order.length
                  ? t('看防骗提醒', 'See reminders')
                  : t('下一个情景', 'Next situation')}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
      ) : (
        <SafetyNote
          lang={lang}
          mistakes={mistakes}
          again={again}
          resume={tips ? () => showTips(false) : undefined}
        />
      )}
    </section>
  )
}

function SafetyNote({
  lang,
  resume,
  mistakes,
  again,
}: {
  lang: Lang
  mistakes: number[]
  resume?: () => void
  again: (order: number[]) => void
}) {
  const t = useWords()
  const url = publicLink('', lang, location) + '/safety'
  return (
    <>
      <div class="safety-summary">
        <ol class="safety-summary-list">
          {situations.map(scene => (
            <li key={scene.id}>
              <Check aria-hidden="true" />
              <div>
                <strong>{t(...scene.reminder)}</strong>
                <p>{t(...scene.why)}</p>
              </div>
            </li>
          ))}
        </ol>
        <div class="safety-end">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={event => {
              // Keep a useful URL in the printed PDF. A tap in the app,
              // including the offline file, replays this exercise in place.
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)
                return
              event.preventDefault()
              again(all)
            }}
          >
            <Code url={url} />
            {t('扫码或点这里重新练', 'Scan or tap to practice')}
          </a>
          {resume && (
            <button class="btn primary full safety-resume" onClick={resume}>
              {t('回到刚才这题', 'Back to question')}
              <ArrowRight />
            </button>
          )}
          {!resume && mistakes.length > 0 && (
            <button class="btn primary full safety-retry" onClick={() => again(mistakes)}>
              <RotateCcw />
              {t(
                '再练犹豫的 ' + mistakes.length + ' 题',
                'Review missed questions (' + mistakes.length + ')',
              )}
            </button>
          )}
          {!resume && (
            <button class="btn soft full safety-all" onClick={() => again(all)}>
              <RotateCcw />
              {t('重练全部情景', 'Try all four again')}
            </button>
          )}
          <button class="btn outline full safety-print" onClick={() => window.print()}>
            <Printer />
            {t('打印提醒单', 'Print reminders')}
          </button>
        </div>
      </div>
    </>
  )
}
