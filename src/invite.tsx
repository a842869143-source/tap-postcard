import { useEffect, useRef, useState } from 'preact/hooks'
import { Check, Copy, Share2, Download, QrCode, Image } from 'lucide-preact'
import { Dialog, useWords } from './ui.tsx'
import type { Lang } from './model.ts'
import type { Plan } from './plan.ts'
import { planPoster } from './plan-poster.ts'
import { Code } from './qrcode.tsx'

// Copy only on request. Without the Clipboard API leave a selectable fallback.
export function CopyText({
  value,
  label,
  visible = false,
}: {
  value: string
  label: string
  visible?: boolean
}) {
  const t = useWords()
  const [copied, done] = useState('')
  const [manual, select] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      done(value)
      select(false)
    } catch {
      select(true)
      requestAnimationFrame(() => {
        field.current?.focus()
        field.current?.select()
      })
    }
  }
  return (
    <>
      {(visible || manual) && (
        <textarea
          class="invite-text"
          readOnly
          ref={field}
          rows={visible ? 4 : 3}
          aria-label={t('待复制的内容', 'Text to copy')}
          value={value}
          onFocus={event => event.currentTarget.select()}
        />
      )}
      <button class="btn primary full copy-choice" onClick={copy}>
        {copied === value ? <Check /> : <Copy />}
        <span role="status">
          {manual
            ? t('请手动复制上面的内容', 'Select and copy the text above')
            : copied === value
              ? t('已复制', 'Copied')
              : label}
        </span>
      </button>
    </>
  )
}

type Props = {
  title: string
  url: string
  detail: string
  close: () => void
  poster?: { ids: Plan; lang: Lang }
}

export function Invite({ title, url, detail, close, poster }: Props) {
  const t = useWords()
  const [failed, error] = useState(false)
  const [src, show] = useState('')
  const [expanded, expand] = useState(false)
  useEffect(() => {
    let current = true
    if (poster)
      void planPoster(poster.ids, poster.lang).then(
        value => current && show(value),
        () => current && show('error'),
      )
    return () => {
      current = false
    }
  }, [url])
  async function share() {
    try {
      error(false)
      await navigator.share({ title, url })
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') error(true)
    }
  }
  return (
    <Dialog title={title} close={close} wide={!!poster}>
      <div class={poster ? 'invite-grid' : 'invite-simple'}>
        {poster && (
          <div class="invite-image">
            {src && src !== 'error' ? (
              <button class="invite-zoom" onClick={() => expand(!expanded)} aria-pressed={expanded}>
                {expanded ? (
                  <Code url={url} />
                ) : (
                  <img alt={t('课单邀请图', 'Plan invitation')} src={src} />
                )}
                <span>
                  {expanded ? <Image /> : <QrCode />}
                  {expanded ? t('查看邀请图', 'View invitation') : t('放大二维码', 'Enlarge QR code')}
                </span>
              </button>
            ) : (
              <Code url={url} />
            )}
          </div>
        )}
        <div class="invite-body">
          <p>{detail}</p>
          {!poster && <Code url={url} />}
          <p class="small">
            {poster
              ? t(
                  '只有一部手机？保存邀请图，回到首页点「打开练习图」选它。首次访问网页版需要联网。',
                  'On one phone, save the image and choose “Open a card” on the home page. The first web visit needs internet.',
                )
              : t(
                  '用另一台手机扫码，或复制链接。首次打开需要联网。',
                  'Scan with another phone or copy the link. The first visit needs internet.',
                )}
          </p>
          <a href={url} class="invite-url" target="_blank" rel="noopener noreferrer">
            {url}
          </a>
          <CopyText value={url} label={t('复制链接', 'Copy link')} />
          {typeof navigator.share === 'function' && (
            <button class="btn soft full" onClick={share}>
              <Share2 />
              {t('分享链接', 'Share link')}
            </button>
          )}
          {poster && src && src !== 'error' && (
            <a
              class="btn full outline save-plan"
              href={src}
              download={'TapPostcard-plan-' + poster.lang + '.png'}
            >
              <Download />
              {t('保存课单邀请图', 'Save plan image')}
            </a>
          )}
          {src === 'error' && (
            <p role="alert">
              {t(
                '无法画出邀请图，仍然可以扫码或复制链接。',
                'Image unavailable. Use the code or copy the link.',
              )}
            </p>
          )}
          {failed && (
            <p role="alert">
              {t('此处无法分享，请复制链接。', 'Sharing unavailable. Copy the link instead.')}
            </p>
          )}
        </div>
      </div>
    </Dialog>
  )
}
