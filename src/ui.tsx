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
            '点「先看演示」看一遍，可以暂停、慢放或选步骤。点「轮到我练」，再点图片上圈出的位置。这里不会真的发消息、打电话或修改设置。',
            'Choose Watch demo to see where to tap. Pause, slow it down or pick a step. Choose Let me try and tap the circles. No real calls, messages or settings change.',
          )}
        </p>
        <h3>{t('哪步不熟就练哪步', 'Revisiting a few steps')}</h3>
        <p>
          {t(
            '练到一半点「看演示」，看完能回到原来那一步。练完点「挑几步复习」，可以单练，也可以把选中的步骤存成新图。',
            'Choose Demo during practice to watch, then return to the same step. After practice, select steps to repeat or save on their own card.',
          )}
        </p>
        <h3>{t('家人发来一张练习图', 'Got a picture?')}</h3>
        <p>
          {t(
            'GIF 动图可以直接看。想跟着点，请保存完整的 PNG 原图，选「打开练习图」，也可以粘贴或拖入原图。只练熟人发来的内容。',
            'Watch GIFs in your photo viewer. To practice, save the original PNG. Choose Open a card, then select, paste or drop the picture. Only use cards from people you trust.',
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
