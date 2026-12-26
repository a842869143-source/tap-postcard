import { createContext } from 'preact'
import type { ComponentChildren } from 'preact'
import { useContext, useLayoutEffect, useRef } from 'preact/hooks'
import { CircleHelp, X, Languages, Check, ChevronLeft } from 'lucide-preact'
import type { Lang } from './model.ts'
import icon from '../art/icon.svg'
import wordmark from '../art/wordmark.svg'

export const Language = createContext<Lang>('zh')
export const useWords = () => {
  const lang = useContext(Language)
  return (zh: string, en: string) => (lang === 'zh' ? zh : en)
}

export function Logo({ home }: { home: () => void }) {
  const lang = useContext(Language)
  const t = useWords()
  return (
    <button onClick={home} class="brand" aria-label={t('放心点 TapPostcard 首页', 'TapPostcard home')}>
      <img class="brand-icon" src={icon} alt="" width="44" height="44" />
      {lang === 'zh' ? (
        <>
          <img class="brand-script" src={wordmark} alt="放心点" width="96" height="33" />
          <small>TapPostcard</small>
        </>
      ) : (
        <span>TapPostcard</span>
      )}
    </button>
  )
}

export function Tools({
  help,
  big,
  zoom,
  toggleLang,
}: {
  help: () => void
  big: boolean
  zoom: () => void
  toggleLang: () => void
}) {
  const t = useWords()
  return (
    <div class="tools preferences">
      <button class="icon-text" onClick={zoom} aria-pressed={big} title={t('切换大字', 'Larger text')}>
        <span class="type-glyph" aria-hidden="true">
          A<b>A</b>
        </span>
        {t('大字', 'Large')}
      </button>
      <button class="icon-text" onClick={toggleLang} aria-label={t('EN · English', '中文')}>
        <Languages />
        {t('EN', '中文')}
      </button>
      <button
        class="round"
        onClick={help}
        title={t('使用说明', 'How to use')}
        aria-label={t('使用说明', 'How to use')}
      >
        <CircleHelp />
      </button>
    </div>
  )
}

export function Back({ action, children }: { action: () => void; children?: ComponentChildren }) {
  const t = useWords()
  return (
    <button class="icon-text back" onClick={action}>
      <ChevronLeft />
      {children || t('首页', 'Home')}
    </button>
  )
}

export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ComponentChildren
  wide?: boolean
}) {
  const t = useWords()
  const ref = useRef<HTMLDialogElement>(null)
  // Make the modal and its focus trap active before the first visible frame.
  useLayoutEffect(() => {
    const el = ref.current!
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
    return () => el.close?.()
  }, [])
  return (
    <dialog
      ref={ref}
      class={wide ? 'wide' : ''}
      aria-labelledby="dialog-title"
      onCancel={e => {
        e.preventDefault()
        close()
      }}
      onClick={e => {
        if (e.target === ref.current) close()
      }}
    >
      <div class="dialog-body">
        <div class="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button class="round" onClick={close} aria-label={t('关闭', 'Close')}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Help({ close }: { close: () => void }) {
  const t = useWords()
  return (
    <Dialog title={t('怎么用「放心点」', 'How to use TapPostcard')} close={close}>
      <div class="prose">
        <h3>{t('第一次练', 'Trying it out')}</h3>
        <p>
          {t(
            '选一个练习，点图片上圈出的位置。这里不会真的发消息、打电话或修改设置。练完可以把提示关掉，自己再找一遍。',
            'Choose a task and tap the circled spot in each picture. No real messages, calls or settings change. When you finish, try without the circles.',
          )}
        </p>
        <h3>{t('家人发来一张练习图', 'Got a picture?')}</h3>
        <p>
          {t(
            '先把整张图存到手机，再选「打开练习图」。看不清就请家人发原图。只练熟人发来的内容。',
            'Save the whole picture and choose Open a card. Ask for the original if it is blurry. Only practice with cards from people you trust.',
          )}
        </p>
        <h3>{t('做给家人', 'Making one for someone')}</h3>
        <p>
          {t(
            '每一步截一张图，遮住隐私，点出目标并写一句话。发之前检查整张图，尤其是放大的部分。',
            'Choose one screenshot per step. Cover private details, mark where to tap and add a short instruction. Check the whole image, including close-ups, before sending.',
          )}
        </p>
        <p class="notice">
          {t(
            '请避开付款、密码、验证码、身份资料和远程控制。看到陌生要求，先停下来给家人打电话。',
            'Avoid payments, passwords, codes, identity documents and remote control. If something seems wrong, stop and call someone you trust.',
          )}
        </p>
        <p>
          {t(
            '图片只在这个页面的内存里处理。刷新会清空草稿。下载和转发后的图片由你保管。',
            'Pictures stay in memory in this tab. Refreshing clears the draft. You control any copies you save or share.',
          )}
        </p>
        <button class="btn primary full" onClick={close}>
          <Check />
          {t('知道了', 'Got it')}
        </button>
      </div>
    </Dialog>
  )
}
