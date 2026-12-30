import {
  ChevronLeft,
  Film,
  Pointer,
  Printer,
  Play,
  Square,
  Check,
  Copy,
  Download,
  Share2,
  ShieldCheck,
  RefreshCcw,
  LoaderCircle,
} from 'lucide-preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Guide } from './guide.tsx'
import { Dialog, useWords } from './ui.tsx'
import { makeClip, demoPoster } from './clip.ts'
import { Code } from './qrcode.tsx'
import { makeCard } from './postcard.ts'
import { publicLink } from './model.ts'
import type { Lesson } from './model.ts'

function shareable(file: File) {
  try {
    return typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
  } catch {
    return false
  }
}

function Movie({ lesson, back }: { lesson: Lesson; back: () => void }) {
  const t = useWords()
  const [clip, setClip] = useState<{ file: File; url: string; still: string } | null>(null)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [status, report] = useState('')
  const [done, setDone] = useState(0)
  const [failed, fail] = useState(false)
  const [run, retry] = useState(0)
  const returnButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    returnButton.current?.focus({ preventScroll: true })
    returnButton.current?.closest('dialog')?.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    const abort = new AbortController()
    let objectUrl = ''
    setDone(0)
    fail(false)
    makeClip(lesson, abort.signal, n => {
      if (!abort.signal.aborted) setDone(n)
    })
      .then(result => {
        if (abort.signal.aborted) return
        objectUrl = URL.createObjectURL(result.file)
        setClip({ ...result, url: objectUrl })
      })
      .catch(() => {
        if (!abort.signal.aborted) fail(true)
      })
    return () => {
      abort.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [lesson, run])
  const canSend = !!(clip && shareable(clip.file))
  async function send() {
    if (!clip) return
    try {
      await navigator.share({ files: [clip.file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        report(t('分享面板没有打开，可以先保存动图。', 'Sharing unavailable. Save the GIF instead.'))
    }
  }

  return (
    <div class="movie-grid">
      <div class="movie-preview">
        {clip ? (
          <img
            src={playing ? clip.url : clip.still}
            alt={t('带操作位置和局部放大的演示', 'Demo with tap positions and close-ups')}
          />
        ) : failed ? (
          <p class="warning" role="alert">
            {t(
              '动图没有生成，请重试或保存练习图。',
              'GIF creation failed. Try again or save the PNG instead.',
            )}
          </p>
        ) : (
          <p class="small" role="status">
            <LoaderCircle class="spin" />
            {t('正在本机制作动图', 'Creating on your device')} {done} / {lesson.steps.length}
          </p>
        )}
      </div>
      <div class="movie-actions">
        <button class="icon-text back-to-card" onClick={back} ref={returnButton}>
          <ChevronLeft />
          {t('返回分享', 'Back to sharing')}
        </button>
        <h3 dir="auto">{lesson.title}</h3>
        <p>
          {t(
            '把动图发给家人，打开就能看。想自己跟着点，请另存 PNG 练习图。',
            'Send this GIF to watch the steps. For hands-on practice, save the PNG card separately.',
          )}
        </p>
        {clip && (
          <>
            <button class="btn soft full preview-motion" onClick={() => setPlaying(!playing)}>
              {playing ? <Square /> : <Play />}
              {playing ? t('停止预览', 'Stop preview') : t('播放预览', 'Play preview')}
            </button>
            {canSend && (
              <button class="btn primary full" onClick={send}>
                <Share2 />
                {t('分享动图', 'Share GIF')}
              </button>
            )}
            <a
              class={'btn full ' + (canSend ? 'outline' : 'primary')}
              download={clip.file.name}
              href={clip.url}
            >
              <Download />
              {t('保存动图', 'Save GIF')}{' '}
              <span class="file-size">{Math.max(1, Math.round(clip.file.size / 1024))} KB</span>
            </a>
          </>
        )}
        {failed && (
          <button class="btn outline full" onClick={() => retry(run + 1)}>
            <RefreshCcw />
            {t('重新生成', 'Try again')}
          </button>
        )}
        {status && <p role="status">{status}</p>}
        <p class="small safe">
          <ShieldCheck />
          {t('仅在本机制作，请检查画面和文字。', 'Created locally. Review every screen and caption.')}
        </p>
      </div>
    </div>
  )
}

export function Share({
  lesson,
  close,
  edit,
  preferDemo = false,
}: {
  lesson: Lesson
  close: () => void
  edit?: () => void
  preferDemo?: boolean
}) {
  const t = useWords()
  const custom = !lesson.topic
  const [viewing, setViewing] = useState(preferDemo && !custom)
  const [poster, setPoster] = useState('')
  const [needCard, prepareCard] = useState(!viewing)
  const url = publicLink(lesson.topic ?? 'open', lesson.lang, location) + (viewing ? '/watch' : '')
  function chooseDemo(value: boolean) {
    if (!value) prepareCard(true)
    setViewing(value)
    showManual('')
    setMessage('')
  }
  const [ok, setOk] = useState(!custom)
  const [problem, setProblem] = useState(false)
  const [message, setMessage] = useState('')
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [manual, showManual] = useState('')
  const [movie, openMovie] = useState(false)
  const [guide, openGuide] = useState(false)
  const guideButton = useRef<HTMLButtonElement>(null)
  const gifButton = useRef<HTMLButtonElement>(null)
  const manualBox = useRef<HTMLTextAreaElement>(null)
  const [a, again] = useState(0)
  const instructions =
    lesson.lang === 'zh'
      ? '先把我发的练习图保存到相册。打开这个链接，再选刚才那张图就能练。点错也没关系。'
      : 'Save the whole picture I sent, open this link, and choose the picture. Try it as often as you like.'
  const copyText = custom ? instructions + '\n' + url : url

  useEffect(() => {
    if (!needCard) return
    let cancelled = false,
      objectUrl = ''
    setProblem(false)
    makeCard(lesson)
      .then(blob => {
        if (cancelled) return
        const file = new File([blob], 'TapPostcard-' + (lesson.topic || 'practice') + '.png', {
          type: 'image/png',
        })
        objectUrl = URL.createObjectURL(file)
        setImage({ file, url: objectUrl })
      })
      .catch(() => {
        if (!cancelled) setProblem(true)
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [a, lesson, needCard])

  useEffect(() => {
    if (!viewing || custom || poster) return
    let active = true
    demoPoster(lesson)
      .then(value => {
        if (active) setPoster(value)
      })
      .catch(() => {
        if (active) setPoster('error')
      })
    return () => {
      active = false
    }
  }, [viewing, custom, lesson, poster])
  async function copy() {
    const link = copyText
    showManual('')
    try {
      await navigator.clipboard.writeText(link)
      setMessage(
        custom
          ? t('用法已复制。另把练习图发给家人。', 'Instructions copied. Send the picture too.')
          : viewing
            ? t('演示链接已复制。', 'Demo link copied.')
            : t('链接已复制。', 'Link copied.'),
      )
    } catch {
      showManual(link)
      setMessage('')
      setTimeout(() => manualBox.current?.select(), 0)
    }
  }
  async function send(file?: File) {
    try {
      if (file) await navigator.share({ files: [file] })
      else
        await navigator.share({
          title: lesson.title,
          text: viewing
            ? t('点开先看演示，想试时就能自己练。', 'Watch the steps, then try them yourself.')
            : t('点开就能练，点错没关系。', 'Try it out, as often as you like.'),
          url,
        })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        setMessage(
          t(
            '这个浏览器没能打开分享面板，可以保存图片或复制链接。',
            'Sharing unavailable. Save the image or copy the link.',
          ),
        )
    }
  }
  // The guide consumes the same flattened pictures as PNG and GIF. Private
  // previews must pass the same explicit check before opening a print view.
  const canExport = ok && (!custom || !!image)
  if (guide && canExport)
    return (
      <Guide
        lesson={lesson}
        close={close}
        back={() => {
          openGuide(false)
          requestAnimationFrame(() => guideButton.current?.focus())
        }}
      />
    )
  const supportsShare = typeof navigator.share === 'function'
  const canSend = image && shareable(image.file)
  return (
    <Dialog
      title={
        movie
          ? t('演示动图 GIF', 'Animated GIF')
          : custom
            ? t('发给家人前，先检查', 'Review before sharing')
            : t('分享给家人', 'Share with family')
      }
      close={close}
      wide
    >
      {movie && ok ? (
        <Movie
          lesson={lesson}
          back={() => {
            openMovie(false)
            requestAnimationFrame(() => gifButton.current?.focus())
          }}
        />
      ) : (
        <div class={'review-grid' + (custom ? '' : ' public-card')}>
          {viewing ? (
            <div class="poster-preview">
              {poster && poster !== 'error' ? (
                <img src={poster} alt={t('演示的第一步', 'First step of the demo')} />
              ) : (
                <p role="status">
                  {poster
                    ? t('预览暂不可用', 'Preview unavailable')
                    : t('正在准备预览…', 'Preparing the preview…')}
                </p>
              )}
            </div>
          ) : (
            <div
              class="card-preview"
              tabIndex={0}
              role="region"
              aria-label={t('完整图片预览', 'Full card preview')}
            >
              {image ? (
                <img
                  src={image.url}
                  alt={t(
                    '将要分享的完整练习图，向下滑动查看',
                    'Full practice picture. Scroll to review.',
                  )}
                />
              ) : problem ? (
                <button class="btn soft" onClick={() => again(a + 1)}>
                  <RefreshCcw />
                  {t('重新生成', 'Try again')}
                </button>
              ) : (
                <span role="status">
                  <LoaderCircle class="spin" />
                  {t('正在生成练习图…', 'Preparing your card…')}
                </span>
              )}
            </div>
          )}
          <div class="share-options">
            <h3 dir="auto">{lesson.title}</h3>
            {custom ? (
              <>
                <p>
                  {t(
                    '请滑动查看整张图，包括放大的部分。图片里的文字和画面，收图的人都能看到。',
                    'Scroll through the picture, including close-ups. Recipients can read all the text and see every image.',
                  )}
                </p>
                <label class="consent">
                  <input
                    type="checkbox"
                    disabled={!image}
                    checked={ok}
                    onChange={e => setOk(e.currentTarget.checked)}
                  />
                  <span>
                    {t(
                      '我已检查整张图，遮住了姓名、头像、号码和其他隐私。',
                      'I checked the entire card and covered names, faces, numbers and other private details.',
                    )}
                  </span>
                </label>
                {edit && (
                  <button class="text-btn" onClick={edit}>
                    {t('回去修改或遮挡', 'Edit or cover details')}
                  </button>
                )}
                <p class="small">
                  {t(
                    '请发送原图，再把下面的用法发给家人。链接本身不含你的截图。',
                    'Send the original picture, then the instructions. The link alone does not include your screenshots.',
                  )}
                </p>
              </>
            ) : (
              <>
                <div
                  class="share-switch"
                  role="group"
                  aria-label={t('打开链接后', 'When the link opens')}
                >
                  <button
                    class="practice-link"
                    aria-pressed={!viewing}
                    onClick={() => chooseDemo(false)}
                  >
                    <Pointer />
                    {t('动手练', 'Practice')}
                  </button>
                  <button class="demo-link" aria-pressed={viewing} onClick={() => chooseDemo(true)}>
                    <Play />
                    {t('看演示', 'Watch demo')}
                  </button>
                </div>
                <div class="qr-line">
                  <Code url={url} />
                  <p>
                    {viewing
                      ? t('扫码先看演示，随时能切到练习。', 'Scan to watch. Switch to practice anytime.')
                      : t('扫码直接练习，点错也能再试。', 'Scan to practice. Try as often as you like.')}
                  </p>
                </div>
                {supportsShare && (
                  <button class="btn primary full" onClick={() => send()}>
                    <Share2 />
                    {viewing ? t('分享演示链接', 'Share demo link') : t('分享链接', 'Share link')}
                  </button>
                )}
              </>
            )}
            {custom && canSend && (
              <button class="btn primary full" disabled={!ok} onClick={() => send(image.file)}>
                <Share2 />
                {t('分享练习图', 'Share picture')}
              </button>
            )}
            {!custom && (
              <button
                class={'btn full ' + (supportsShare ? 'outline' : 'primary')}
                onClick={() => copy()}
              >
                <Copy />
                {viewing ? t('复制演示链接', 'Copy demo link') : t('复制练习链接', 'Copy practice link')}
              </button>
            )}
            {!viewing &&
              (ok && image ? (
                <a
                  class={'btn full ' + (custom && !canSend ? 'primary' : 'outline')}
                  href={image.url}
                  download={image.file.name}
                >
                  <Download />
                  {t('保存练习图', 'Save picture')}
                </a>
              ) : (
                <button disabled class="btn full outline">
                  <Download />
                  {t('保存练习图', 'Save picture')}
                </button>
              ))}
            {!viewing && ok && (image || !custom) && (
              <p class="small save-tip">
                {t(
                  '若浏览器不支持下载，可尝试长按图片保存。',
                  'If download is blocked, try holding the picture to save it.',
                )}
              </p>
            )}
            {custom && (
              <button class="btn full outline" onClick={() => copy()}>
                <Copy />
                {t('复制打开方法', 'Copy instructions')}
              </button>
            )}
            {(viewing || custom) && (
              <button
                ref={gifButton}
                class="btn soft full make-gif"
                disabled={!canExport}
                onClick={() => openMovie(true)}
              >
                <Film />
                {t('生成演示动图 GIF', 'Make a demo GIF')}
              </button>
            )}
            {viewing && (
              <p class="small share-tip">
                {t(
                  'GIF 可以直接看。想跟着点，选「动手练」保存练习图。',
                  'GIFs are for viewing. Choose Practice for a picture you can tap.',
                )}
              </p>
            )}
            <button
              ref={guideButton}
              class="btn outline full open-guide"
              data-testid="guide-open"
              disabled={!canExport}
              onClick={() => openGuide(true)}
            >
              <Printer />
              {t('打印步骤图 / 存 PDF', 'Print steps / Save PDF')}
            </button>
            {!custom && edit && (
              <button class="text-btn" onClick={edit}>
                {t('改成自己的练习图', 'Adapt this card')}
              </button>
            )}
            {manual && (
              <textarea
                class="manual"
                aria-label={t('请手动复制', 'Copy manually')}
                ref={manualBox}
                value={manual}
                readOnly
                rows={4}
              />
            )}
            <div role="status" class="share-message">
              {message && (
                <>
                  <Check />
                  {message}
                </>
              )}
            </div>
            <span class="small safe">
              <ShieldCheck />
              {custom
                ? t('仅在本机生成，无云端副本。', 'Created on this device. No cloud copy.')
                : t('不用下载应用，也不用注册。', 'No install or sign-up.')}
            </span>
          </div>
        </div>
      )}
    </Dialog>
  )
}
