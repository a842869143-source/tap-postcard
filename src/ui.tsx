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
            '点「先看演示」看一遍，可以暂停、慢放或选步骤。点「轮到我练」，再点图片上圈出的位置。小按钮看不清，就点「放大看」，大图上也能直接练。',
            'Choose Watch demo to see where to tap. Pause, slow it down or pick a step. Choose Let me try and tap the circles. Use Zoom in to tap a small button in the close-up.',
          )}
        </p>
        <h3>{t('哪步不熟就练哪步', 'Revisiting a few steps')}</h3>
        <p>
          {t(
            '练到一半点「看演示」，看完能回到原来那一步。练完点「挑几步复习」，可以单练，也可以把选中的步骤存成新图。',
            'Choose Demo during practice to watch, then return to the same step. After practice, select steps to repeat or save on their own card.',
          )}
        </p>
        <p>
          {t(
            '练到一半回首页，点「继续」就能接着练。在家和出门各记一处进度，刷新后清空。',
            'To take a break, return home. Each set remembers one place until you reload or close this tab.',
          )}
        </p>
        <h3>{t('想用纸跟着练', 'Prefer a paper copy?')}</h3>
        <p>
          {t(
            '首页点「打印」，可以选一张扫码练习单，或四页带大图的步骤。只想印一项，可从「分享」打开步骤图。',
            'Open Print on the home page for a sheet of codes or four illustrated guides. For one guide, choose Share on a lesson.',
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
            '选截图，先遮住隐私，再点出位置、写一句话。可以复制上一步，或给同尺寸的截图遮住相同区域。发出或打印前，请逐张检查，包括放大的部分。',
            'Cover private details, pick a spot and add one instruction. You can duplicate a step or repeat a cover on matching screenshots. Check every image and close-up before sharing or printing.',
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
            '图片只在这个页面的内存里处理。刷新会清空草稿。下载和打印的副本由你保管。只使用可信的打印机。',
            'Pictures stay in memory in this tab. Refreshing clears the draft. Use a trusted printer and keep saved copies safe.',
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
