import { Check, Copy, Download, Share2, ShieldCheck, RefreshCcw, LoaderCircle } from 'lucide-preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Dialog, useWords } from './ui.tsx'
import { makeCard, qrMatrix } from './postcard.ts'
import { publicLink } from './model.ts'
import type { Lesson } from './model.ts'

function Code({ url }: { url: string }) {
  const matrix = qrMatrix(url)
  let path = ''
  matrix.forEach((row, y) =>
    row.forEach((dot, x) => {
      if (dot) path += 'M' + x + ' ' + y + 'h1v1h-1Z'
    }),
  )
  return (
    <svg
      viewBox={'0 0 ' + matrix.length + ' ' + matrix.length}
      width="168"
      height="168"
      class="qr"
      aria-hidden="true"
    >
      <rect width="100%" height="100%" fill="white" />
      <path fill="#18274b" shape-rendering="crispEdges" d={path} />
    </svg>
  )
}

export function Share({
  lesson,
  close,
  edit,
}: {
  lesson: Lesson
  close: () => void
  edit?: () => void
}) {
  const t = useWords()
  const custom = !lesson.topic
  const url = publicLink(lesson.topic ?? 'open', lesson.lang, location)
  const [ok, setOk] = useState(!custom)
  const [problem, setProblem] = useState(false)
  const [message, setMessage] = useState('')
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [manual, showManual] = useState(false)
  const manualBox = useRef<HTMLTextAreaElement>(null)
  const [a, again] = useState(0)
  const instructions =
    lesson.lang === 'zh'
      ? '先把我发的练习图保存到相册。打开这个链接，再选刚才那张图就能练。点错也没关系。'
      : 'Save the whole picture I sent, open this link, and choose the picture. Try it as often as you like.'
  const copyText = custom ? instructions + '\n' + url : url

  useEffect(() => {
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
  }, [a, lesson])

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText)
      setMessage(
        custom
          ? t('用法已复制。另把练习图发给家人。', 'Instructions copied. Send the picture too.')
          : t('链接已复制。', 'Link copied.'),
      )
    } catch {
      showManual(true)
      setTimeout(() => manualBox.current?.select(), 0)
    }
  }
  async function send(file?: File) {
    try {
      if (file) await navigator.share({ files: [file] })
      else
        await navigator.share({
          title: lesson.title,
          text: t('点开就能练，点错没关系。', 'Try it out, as often as you like.'),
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
  const supportsShare = typeof navigator.share === 'function'
  const canSend = supportsShare && image && navigator.canShare?.({ files: [image.file] })
  return (
    <Dialog
      title={custom ? t('发给家人前，先检查', 'Review before sharing') : t('分享练习', 'Share practice')}
      close={close}
      wide
    >
      <div class="review-grid">
        <div
          class="card-preview"
          tabIndex={0}
          role="region"
          aria-label={t('完整图片预览', 'Full card preview')}
        >
          {image ? (
            <img
              src={image.url}
              alt={t('将要分享的完整练习图，向下滑动查看', 'Full practice picture. Scroll to review.')}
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
              <div class="qr-line">
                <Code url={url} />
                <p>{t('手机扫码或点链接，直接开始练。', 'Scan or open the link to practice.')}</p>
              </div>
              {supportsShare && (
                <button class="btn primary full" onClick={() => send()}>
                  <Share2 />
                  {t('分享链接', 'Share link')}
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
            <button class={'btn full ' + (supportsShare ? 'outline' : 'primary')} onClick={copy}>
              <Copy />
              {t('复制练习链接', 'Copy practice link')}
            </button>
          )}
          {ok && image ? (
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
          )}
          {ok && image && (
            <p class="small save-tip">
              {t(
                '若浏览器不支持下载，可尝试长按图片保存。',
                'If download is blocked, try holding the picture to save it.',
              )}
            </p>
          )}
          {custom && (
            <button class="btn full outline" onClick={copy}>
              <Copy />
              {t('复制打开方法', 'Copy instructions')}
            </button>
          )}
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
              value={copyText}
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
    </Dialog>
  )
}
