import { render } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Share2, Trash2, ShieldCheck, ExternalLink, Type } from 'lucide-preact'
import { Back, Help, Language, Logo, Tools } from './ui.tsx'
import { Home, Reader } from './home.tsx'
import { demo } from './lessons.ts'
import { Editor } from './editor.tsx'
import { Practice } from './practice.tsx'
import { Share } from './share.tsx'
import { Sheet } from './sheet.tsx'
import { Guide } from './guide.tsx'
import { Classroom } from './classroom.tsx'
import { GesturePanel } from './gesture-panel.tsx'
import { PlanPanel } from './plan-panel.tsx'
import { Safety } from './safety-panel.tsx'
import { Invite } from './invite.tsx'
import { current, routeHash } from './routes.ts'
import type { Route } from './routes.ts'
import type { Activity } from './artwork.tsx'
import { defaultPlan, nextInPlan } from './plan.ts'
import type { Plan } from './plan.ts'
import { useProgress } from './progress.ts'
import { groups, groupOf, publicLink, nextTopic, remix } from './model.ts'
import type { Lang, Lesson, Topic, Draft, Group, Bookmark } from './model.ts'

const ignore = () => {}
const fresh = (lang: Lang): Draft => ({ title: '', steps: [], lang })

function App() {
  const [route, set] = useState<Route>(current)
  const { lang, page, lesson } = route
  const group = !route.plan && lesson?.topic ? groupOf(lesson.topic) : (route.group ?? 'daily')
  const { plan } = route
  const { marks, savePosition, finish, bookmark, completed, progress, restart } = useProgress(plan)
  const sourceGroup = useRef<Group>(group)
  const latest = useRef<Plan>(plan ?? defaultPlan)
  const classroom = useMemo(
    () => (page === 'classroom' && plan ? plan.map(id => demo(id, lang)) : null),
    [page, lang, plan],
  )
  const [draft, update] = useState<Draft>(() => fresh(lang))
  const [book, showBook] = useState<Lesson[] | null>(null)
  const [inviting, invite] = useState(false)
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
    const hash = routeHash(next, collection)
    if (next.plan && !next.badPlan) latest.current = next.plan
    if (!next.plan) sourceGroup.current = collection
    // Only public route names go into browser history, never user text or images.
    try {
      if (location.hash !== hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash)
    } catch {
      /* Some local file viewers do not implement History. */
    }
    send(null)
    showBook(null)
    invite(false)
    set({ ...next, group: collection })
  }
  function home() {
    navigate({ page: 'home', lang })
  }
  function activity(page: Activity) {
    navigate({
      page,
      lang,
      plan: page === 'plan' || page === 'classroom' ? latest.current : undefined,
      gesture: page === 'gestures' ? 'hold' : undefined,
    })
  }
  function backToPlan() {
    navigate({ page: 'plan', lang, plan })
  }
  function planPractice(id: Topic, repeat = route.repeat) {
    navigate({
      page: 'practice',
      lang,
      plan,
      repeat,
      lesson: demo(id, lang),
      resume: repeat ? undefined : bookmark(id, plan),
    })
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
    navigate({ ...route, lang: next, lesson: lesson?.topic ? demo(lesson.topic, next) : lesson }, true)
  }

  // Bind before the first paint. A hash change can be dispatched between
  // mounting and the first deferred effect, especially in WebKit.
  useLayoutEffect(() => {
    function sync() {
      send(null)
      showBook(null)
      explain(false)
      const next = current()
      invite(false)
      if (next.plan && !next.badPlan) latest.current = next.plan
      if (next.plan) next.group = sourceGroup.current
      else if (next.group) sourceGroup.current = next.group
      if (next.lesson?.topic) next.resume = bookmark(next.lesson.topic, next.plan)
      set(next)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [bookmark])
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title =
      (lesson?.topic
        ? lesson.title + ' · '
        : page === 'plan'
          ? t('家庭课单 · ', 'Family plan · ')
          : page === 'gestures'
            ? t('手势练习 · ', 'Gesture practice · ')
            : page === 'safety'
              ? t('防骗练习 · ', 'Scam safety · ')
              : page === 'classroom'
                ? t('一起讲 · ', 'Teach together · ')
                : '') + t('放心点 · TapPostcard', 'TapPostcard · Practice together')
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
  const shareActivity = (
    <button class="icon-text blue share-activity" onClick={() => invite(true)}>
      <Share2 />
      {t('分享', 'Share')}
    </button>
  )
  const leavePractice = preview ? create : plan ? backToPlan : home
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
        {!classroom && (
          <header class="page-head">
            {playing && lesson ? (
              <>
                <Back action={leavePractice}>
                  {preview ? t('返回制作', 'Edit') : plan ? t('课单', 'Plan') : t('首页', 'Home')}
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
        )}
        <main>
          {page === 'home' && (
            <Home
              start={practice}
              group={group}
              choose={choose}
              activity={activity}
              bookmark={marks[group]}
              completed={completed}
              sheet={() => navigate({ page: 'sheet', lang })}
              read={() => navigate({ page: 'open', lang })}
              create={create}
              share={id => send(demo(id, lang))}
              lang={lang}
              hasDraft={hasDraft}
            />
          )}
          {page === 'gestures' && (
            <GesturePanel
              lang={lang}
              home={home}
              initial={route.gesture}
              share={shareActivity}
              onSelect={gesture => navigate({ ...route, gesture }, true)}
            />
          )}
          {page === 'safety' && <Safety lang={lang} home={home} share={shareActivity} />}
          {classroom && <Classroom lessons={classroom} exit={backToPlan} />}
          {page === 'plan' && plan && (
            <PlanPanel
              key={plan.join()}
              bad={route.badPlan}
              lang={lang}
              ids={plan}
              home={home}
              progress={progress}
              bookmark={id => bookmark(id, plan)}
              start={id => planPractice(id)}
              update={ids => navigate({ page: 'plan', lang, plan: ids })}
              print={() => showBook(plan.map(id => demo(id, lang)))}
              teach={() => navigate({ page: 'classroom', lang, plan })}
              restart={() => {
                restart(plan)
                planPractice(plan[0]!)
              }}
              repeat={items => planPractice(items[0]!, items)}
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
              showPlan={plan => navigate({ page: 'plan', lang, plan })}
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
              key={(plan?.join() ?? '') + (lesson.topic ?? page)}
              lesson={lesson}
              share={(value = lesson) => send(value)}
              watching={!!route.watching}
              blocked={!!share || help}
              watchAt={route.watchAt}
              watch={watching => navigate({ ...route, watching, watchAt: undefined }, true)}
              home={leavePractice}
              inPlan={!!plan}
              remix={() => (preview ? create() : adapt(lesson))}
              preview={preview}
              resume={route.resume}
              onPosition={route.repeat ? ignore : savePosition}
              onFinish={route.repeat ? ignore : finish}
              next={
                lesson.topic
                  ? route.repeat
                    ? route.repeat[route.repeat.indexOf(lesson.topic) + 1]
                    : plan
                      ? nextInPlan(plan, progress, lesson.topic)
                      : nextTopic(lesson.topic, completed)
                  : undefined
              }
              start={id => (plan ? planPractice(id) : practice(id, false, bookmark(id)))}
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
        {inviting && (
          <Invite
            title={
              page === 'safety'
                ? t('分享防骗练习', 'Share scam safety')
                : t('分享这个手势', 'Share this gesture')
            }
            detail={
              page === 'safety'
                ? t(
                    '打开后从第一个情景开始，不含你的选择。',
                    'Starts at the first situation without your answers.',
                  )
                : t('打开后可以直接练当前手势。', 'Opens at this gesture, ready to try.')
            }
            url={
              publicLink('', lang, location) +
              (page === 'safety' ? '/safety' : '/gestures/' + (route.gesture ?? 'hold'))
            }
            close={() => invite(false)}
          />
        )}
        {book && (
          <Guide
            plan={page === 'plan'}
            lesson={book}
            close={() => showBook(null)}
            back={() => showBook(null)}
          />
        )}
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
