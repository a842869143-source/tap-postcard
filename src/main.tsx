import { render } from 'preact'
import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { Share2, Trash2, ShieldCheck, ExternalLink, Type } from 'lucide-preact'
import { Back, Help, Language, Logo, Tools } from './ui.tsx'
import { Home, Reader } from './home.tsx'
import { demo } from './lessons.ts'
import { Editor } from './editor.tsx'
import { Practice } from './practice.tsx'
import { Share } from './share.tsx'
import { Sheet } from './sheet.tsx'
import { Guide } from './guide.tsx'
import { groups, groupOf, isTopic, nextTopic, remix } from './model.ts'
import type { Lang, Lesson, Topic, Draft, Group, Bookmark } from './model.ts'

type Page = 'home' | 'sheet' | 'open' | 'create' | 'practice' | 'preview'
type Route = {
  page: Page
  lang: Lang
  lesson?: Lesson
  watching?: boolean
  watchAt?: number
  group?: Group
  resume?: Bookmark
}
const fresh = (lang: Lang): Draft => ({ title: '', steps: [], lang })

function current(): Route {
  const [prefix = '', id = '', mode = '', chapter = '', ...extra] = location.hash.slice(1).split('/')
  const lang = prefix === 'en' ? 'en' : 'zh'
  if (isTopic(id)) {
    const lesson = demo(id, lang)
    const watching = mode === 'watch'
    // A family help link points at a single paused demo chapter. It must never
    // skip a practice step or write progress. Ignore malformed chapter numbers.
    const watchAt =
      watching && !extra.length && /^[1-5]$/.test(chapter) && Number(chapter) <= lesson.steps.length
        ? Number(chapter) - 1
        : undefined
    return { lang, page: 'practice', lesson, watching, watchAt }
  }
  const group =
    id === 'outing' || (['sheet', 'open', 'create'].includes(id) && mode === 'outing')
      ? 'outing'
      : 'daily'
  return { lang, group, page: id === 'create' || id === 'open' || id === 'sheet' ? id : 'home' }
}

function App() {
  const [route, set] = useState<Route>(current)
  const { lang, page, lesson } = route
  const group = lesson?.topic ? groupOf(lesson.topic) : (route.group ?? 'daily')
  const marks = useRef<Partial<Record<Group, Bookmark>>>({})
  const savePosition = useCallback((mark: Bookmark) => {
    const key = groupOf(mark.topic)
    if (mark.at > 0) marks.current[key] = mark
    else if (marks.current[key]?.topic === mark.topic) delete marks.current[key]
  }, [])
  const [draft, update] = useState<Draft>(() => fresh(lang))
  // This visit only. No profile, storage or tracking across visits.
  const [completed, record] = useState<Topic[]>([])
  const [book, showBook] = useState<Lesson[] | null>(null)
  const finish = useCallback((topic: Topic) => {
    record(current => (current.includes(topic) ? current : [...current, topic]))
    const key = groupOf(topic)
    if (marks.current[key]?.topic === topic) delete marks.current[key]
  }, [])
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
    const collection = next.group ?? group
    const suffix = collection === 'outing' ? '/outing' : ''
    const publicPages = {
      home: collection === 'outing' ? 'outing' : '',
      sheet: 'sheet' + suffix,
      preview: 'create' + suffix,
      practice: 'open' + suffix,
      create: 'create' + suffix,
      open: 'open' + suffix,
    }
    const section = next.lesson?.topic || publicPages[next.page]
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
    showBook(null)
    set({ ...next, group: collection })
  }
  function home() {
    navigate({ page: 'home', lang })
  }
  function create() {
    if (!hasDraft) update(fresh(lang))
    navigate({ page: 'create', lang })
  }
  function choose(collection: Group) {
    if (group !== collection) navigate({ ...route, group: collection }, true)
  }
  function practice(id: Topic, watching = false, resume?: Bookmark) {
    navigate({ page: 'practice', lesson: demo(id, lang), lang, watching, resume })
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
      showBook(null)
      explain(false)
      const next = current()
      if (next.lesson?.topic) {
        const mark = marks.current[groupOf(next.lesson.topic)]
        if (mark?.topic === next.lesson.topic) next.resume = mark
      }
      set(next)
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

  function closeShare() {
    send(null)
    if (working) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLButtonElement>('.editor-actions .primary')?.focus(),
      )
    }
  }
  const edit = share
    ? () => {
        closeShare()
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
              group={group}
              choose={choose}
              bookmark={marks.current[group]}
              completed={completed}
              sheet={() => navigate({ page: 'sheet', lang })}
              read={() => navigate({ page: 'open', lang })}
              create={create}
              share={id => send(demo(id, lang))}
              lang={lang}
              hasDraft={hasDraft}
            />
          )}
          {page === 'sheet' && (
            <Sheet
              book={() => showBook(groups[group].map(id => demo(id, lang)))}
              group={group}
              choose={choose}
              lang={lang}
              home={home}
              start={practice}
            />
          )}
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
              watchAt={route.watchAt}
              watch={watching => navigate({ ...route, watching, watchAt: undefined }, true)}
              home={preview ? create : home}
              remix={() => (preview ? create() : adapt(lesson))}
              preview={preview}
              resume={route.resume}
              onPosition={savePosition}
              onFinish={finish}
              next={lesson.topic ? nextTopic(lesson.topic, completed) : undefined}
              start={id =>
                practice(
                  id,
                  false,
                  marks.current[group]?.topic === id ? marks.current[group] : undefined,
                )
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
        {book && <Guide lesson={book} close={() => showBook(null)} back={() => showBook(null)} />}
        {share && <Share preferDemo={!!route.watching} lesson={share} close={closeShare} edit={edit} />}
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
