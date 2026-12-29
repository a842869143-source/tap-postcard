import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { Share2, Trash2, ShieldCheck, ExternalLink, Type } from 'lucide-preact'
import { Back, Help, Language, Logo, Tools } from './ui.tsx'
import { Home, Reader } from './home.tsx'
import { demo } from './lessons.ts'
import { Editor } from './editor.tsx'
import { Practice } from './practice.tsx'
import { Share } from './share.tsx'
import { Sheet } from './sheet.tsx'
import { isTopic, remix } from './model.ts'
import type { Lang, Lesson, Topic, Draft } from './model.ts'

type Page = 'home' | 'sheet' | 'open' | 'create' | 'practice' | 'preview'
type Route = { page: Page; lang: Lang; lesson?: Lesson; watching?: boolean }
const fresh = (lang: Lang): Draft => ({ title: '', steps: [], lang })

function current(): Route {
  const [prefix = '', id = '', mode = ''] = location.hash.slice(1).split('/')
  const lang = prefix === 'en' ? 'en' : 'zh'
  if (isTopic(id)) return { lang, page: 'practice', lesson: demo(id, lang), watching: mode === 'watch' }
  return { lang, page: id === 'create' || id === 'open' || id === 'sheet' ? id : 'home' }
}

function App() {
  const [route, set] = useState<Route>(current)
  const { lang, page, lesson } = route
  const [draft, update] = useState<Draft>(() => fresh(lang))
  // This visit only. No profile, storage or tracking across visits.
  const [completed, record] = useState<Topic[]>([])
  const [share, send] = useState<Lesson | null>(null)
  const [big, zoom] = useState(false),
    [help, explain] = useState(false)
  const [epoch, renew] = useState(0)
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  const preview = page === 'preview',
    playing = page === 'practice' || preview
  const working = page === 'create'
  const hasDraft = !!(draft.steps.length || draft.title)
  function navigate(next: Route, replace = false) {
    const section =
      next.lesson?.topic ||
      (next.page === 'home'
        ? ''
        : next.page === 'preview'
          ? 'create'
          : next.page === 'practice'
            ? 'open'
            : next.page)
    const hash =
      '#' +
      next.lang +
      (section ? '/' + section : '') +
      (next.watching && next.lesson?.topic ? '/watch' : '')
    // Only public route names go into browser history, never user text or images.
    try {
      if (location.hash !== hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash)
    } catch {
      /* Some local file viewers do not implement History. */
    }
    send(null)
    set(next)
  }
  function home() {
    navigate({ page: 'home', lang })
  }
  function create() {
    if (!hasDraft) update(fresh(lang))
    navigate({ page: 'create', lang })
  }
  function practice(id: Topic, watching = false) {
    navigate({ page: 'practice', lesson: demo(id, lang), lang, watching })
  }
  function adapt(l: Lesson) {
    if (
      hasDraft &&
      !confirm(t('用这份练习替换当前草稿？', 'Replace your current draft with this card?'))
    )
      return
    update(remix(l))
    navigate({ page: 'create', lang })
    renew(epoch + 1)
  }
  function clear() {
    if (
      !confirm(
        t(
          '要清空这份草稿吗？已经保存的图片不会改变。',
          'Clear this draft? Saved pictures will not change.',
        ),
      )
    )
      return
    update(fresh(lang))
    renew(epoch + 1)
  }
  function language() {
    const next = lang === 'zh' ? 'en' : 'zh'
    if (!draft.steps.length) update({ ...draft, lang: next })
    navigate({ page, lang: next, lesson: lesson?.topic ? demo(lesson.topic, next) : lesson }, true)
  }

  useEffect(() => {
    function sync() {
      send(null)
      explain(false)
      set(current())
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title =
      (lesson?.topic ? lesson.title + ' · ' : '') +
      t('放心点 · TapPostcard', 'TapPostcard · Practice together')
    window.scrollTo(0, 0)
  }, [lang, page, lesson?.topic])

  const edit = share
    ? () => {
        send(null)
        if (working) return
        if (preview) create()
        else adapt(share)
      }
    : undefined
  return (
    <Language.Provider value={lang}>
      <div class={'app ' + page + '-page' + (big ? ' large' : '')}>
        <header class="page-head">
          {playing && lesson ? (
            <>
              <Back action={preview ? create : home}>
                {preview ? t('返回制作', 'Edit') : t('首页', 'Home')}
              </Back>
              <strong class="simulation">
                <ShieldCheck />
                {route.watching ? t('模拟演示', 'Demo only') : t('模拟练习', 'Practice only')}
              </strong>
              <div class="tools">
                <button
                  class="round"
                  onClick={() => zoom(!big)}
                  aria-pressed={big}
                  aria-label={t('切换大字', 'Large text')}
                >
                  <Type />
                </button>
                <button class="icon-text blue" onClick={() => send(lesson)}>
                  <Share2 />
                  {t('分享', 'Share')}
                </button>
              </div>
            </>
          ) : working ? (
            <>
              <Back action={home} />
              <strong>{t('制作练习图', 'Make a card')}</strong>
              {hasDraft ? (
                <button class="icon-text" onClick={clear}>
                  <Trash2 />
                  {t('清空草稿', 'Clear')}
                </button>
              ) : (
                <button class="icon-text" onClick={() => explain(true)}>
                  {t('帮助', 'Help')}
                </button>
              )}
            </>
          ) : (
            <>
              <Logo home={home} />
              <Tools
                big={big}
                zoom={() => zoom(!big)}
                toggleLang={language}
                help={() => explain(true)}
              />
            </>
          )}
        </header>
        <main>
          {page === 'home' && (
            <Home
              start={practice}
              completed={completed}
              sheet={() => navigate({ page: 'sheet', lang })}
              read={() => navigate({ page: 'open', lang })}
              create={create}
              share={id => send(demo(id, lang))}
              lang={lang}
              hasDraft={hasDraft}
            />
          )}
          {page === 'sheet' && <Sheet lang={lang} home={home} start={practice} />}
          {page === 'open' && (
            <Reader
              key={lang}
              lang={lang}
              home={home}
              start={data => navigate({ page: 'practice', lang, lesson: data })}
            />
          )}
          {working && (
            <Editor
              key={epoch}
              draft={draft}
              update={update}
              sample={() => adapt(demo('photo', lang))}
              preview={data => navigate({ page: 'preview', lang, lesson: data })}
              share={send}
            />
          )}
          {playing && lesson && (
            <Practice
              key={lesson.topic ?? page}
              lesson={lesson}
              share={(value = lesson) => send(value)}
              watching={!!route.watching}
              blocked={!!share || help}
              watch={watching => navigate({ ...route, watching }, true)}
              home={preview ? create : home}
              remix={() => (preview ? create() : adapt(lesson))}
              preview={preview}
              onFinish={topic =>
                record(current => (current.includes(topic) ? current : [...current, topic]))
              }
            />
          )}
        </main>
        {page === 'home' && (
          <footer>
            <span>
              <ShieldCheck />
              {t('图片在本机处理，无需注册', 'Local image processing. No account.')}
            </span>
            <div>
              <button onClick={() => explain(true)}>{t('使用说明', 'How to use')}</button>
              <a
                href="https://github.com/a842869143-source/tap-postcard"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub <ExternalLink size={15} />
              </a>
            </div>
          </footer>
        )}
        {help && <Help close={() => explain(false)} />}
        {share && (
          <Share preferDemo={!!route.watching} lesson={share} close={() => send(null)} edit={edit} />
        )}
      </div>
    </Language.Provider>
  )
}

render(<App />, document.getElementById('app')!)
if (
  (location.protocol === 'https:' || location.hostname === '127.0.0.1') &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* Offline cache is optional. */
  })
}
