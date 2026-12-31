import { useState } from 'preact/hooks'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  ListChecks,
  Mail,
  Pencil,
  Presentation,
  Printer,
  RotateCcw,
  Share2,
  X,
} from 'lucide-preact'
import type { Lang, Topic, Bookmark } from './model.ts'
import { topics } from './model.ts'
import { titles, totals } from './lessons.ts'
import { moveTopic, nextInPlan, planLink, planLimit, presets, toggleTopic } from './plan.ts'
import type { Plan } from './plan.ts'
import { Back, Dialog, useWords } from './ui.tsx'
import { Badge, Patch } from './artwork.tsx'
import portrait from '../art/family.webp'
import { CopyText, Invite } from './invite.tsx'

interface Props {
  lang: Lang
  ids: Plan
  bad?: boolean
  home: () => void
  progress: Plan
  bookmark: (id: Topic) => Bookmark | undefined
  start: (id: Topic) => void
  update: (ids: Plan) => void
  teach: () => void
  print: () => void
  restart: () => void
  repeat: (ids: Plan) => void
}

function PickPlan({
  ids,
  apply,
  close,
}: {
  ids: Plan
  apply: (value: Plan) => void
  close: () => void
}) {
  const t = useWords()
  const [chosen, set] = useState<Plan>(ids)
  const [announcement, announce] = useState('')
  const title = (id: Topic) => t(...titles[id])
  const full = chosen.length === planLimit
  function change(next: Plan) {
    set(next)
    announce(
      next.length
        ? t('当前顺序，', 'Order, ') + next.map(title).join(t('，', ', '))
        : t('还没选练习', 'No tasks selected'),
    )
  }
  return (
    <Dialog title={t('挑选和排序', 'Choose and order tasks')} wide close={close}>
      <div class="plan-picker">
        <div class="quick-plans">
          <span>{t('试试搭配', 'Try a set')}</span>
          {presets.map(item => (
            <button
              key={item.title[1]}
              class="icon-text"
              aria-pressed={item.ids.join() === chosen.join()}
              onClick={() => change(item.ids)}
            >
              {t(item.title[0], item.title[1])}
            </button>
          ))}
        </div>
        <div class="pick-columns">
          <section>
            <h3>{t('选 1 到 4 项', 'Pick 1 to 4 tasks')}</h3>
            <div class="plan-catalog">
              {topics.map(id => {
                const picked = chosen.includes(id)
                return (
                  <button
                    class="pick-topic"
                    data-topic={id}
                    key={id}
                    disabled={full && !picked}
                    aria-pressed={picked}
                    onClick={() => change(toggleTopic(chosen, id))}
                  >
                    <Badge id={id} />
                    <span>{title(id)}</span>
                    {picked && <Check aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
            {full && (
              <p class="small">
                {t('已选满。先取消一项，就能换新的。', 'Plan full. Uncheck one to add another.')}
              </p>
            )}
          </section>
          <section>
            <h3>{t('练习顺序', 'Practice order')}</h3>
            {chosen.length === 0 && (
              <p class="small">{t('点上面的练习加入课单。', 'Pick a task to begin.')}</p>
            )}
            <ol class="picked-order">
              {chosen.map((id, idx) => (
                <li key={id} data-topic={id}>
                  <strong>
                    {idx + 1}. {title(id)}
                  </strong>
                  <div>
                    <button
                      class="round move-up"
                      onClick={() => change(moveTopic(chosen, id, -1))}
                      aria-label={t('上移', 'Move up ') + title(id)}
                      disabled={!idx}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      class="round move-down"
                      onClick={() => change(moveTopic(chosen, id, 1))}
                      aria-label={t('下移', 'Move down ') + title(id)}
                      disabled={idx === chosen.length - 1}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      class="round remove-task"
                      onClick={() => change(toggleTopic(chosen, id))}
                      aria-label={t('移除', 'Remove ') + title(id)}
                    >
                      <X />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <span class="screen-only-label" role="status">
          {announcement}
        </span>
        <div class="pick-footer">
          <button class="text-btn" disabled={!chosen.length} onClick={() => change([])}>
            {t('重选', 'Clear')}
          </button>
          <button class="btn primary apply-plan" disabled={!chosen.length} onClick={() => apply(chosen)}>
            <Check />
            {t('用这份课单', 'Use this plan')} ({chosen.length})
          </button>
        </div>
      </div>
    </Dialog>
  )
}

function Reply({ ids, close, restart }: { ids: Plan; close: () => void; restart: (ids: Plan) => void }) {
  const t = useWords()
  const [again, set] = useState<Plan>([])
  const selected = ids.filter(id => again.includes(id))
  const line = (items: Plan) => items.map(id => t(...titles[id])).join(t('、', ', '))
  const message =
    t('这份课单我练完啦！', 'I finished the practice plan!') +
    (selected.length
      ? t(
          '想再和你一起练' + line(selected) + '，有空一起看看吗？',
          ' Could we try these tasks together? ' + line(selected) + '.',
        )
      : t(
          '这些我都能自己试试了，谢谢你陪我练。',
          ' I feel ready to try each task on my own. Thanks for helping me practice.',
        ))
  return (
    <Dialog title={t('给家人回句话', 'A note for family')} close={close}>
      <div class="plan-reply">
        <p>
          {t(
            '还想一起练哪项？勾好后可以复制下面的话，也可以只重练勾选的项目。',
            'Which tasks would you like help with? Choose any to change the note or practice them again.',
          )}
        </p>
        {ids.map(id => (
          <label key={id}>
            <input
              type="checkbox"
              checked={again.includes(id)}
              onChange={() => set(toggleTopic(again, id))}
            />
            {t(...titles[id])}
          </label>
        ))}
        <CopyText value={message} visible label={t('复制回信', 'Copy my note')} />
        {selected.length > 0 && (
          <button class="btn soft full reply-retry" onClick={() => restart(selected)}>
            <RotateCcw />
            {t('只重练勾选的项目', 'Practice checked tasks')}
          </button>
        )}
        <p class="small">
          {t(
            '由你自己发给家人。不会自动发送或附上图片。',
            'You choose who to send it to. No automatic delivery or pictures.',
          )}
        </p>
      </div>
    </Dialog>
  )
}

export function PlanPanel({
  lang,
  ids,
  bad,
  home,
  progress,
  bookmark,
  start,
  update,
  teach,
  print,
  restart,
  repeat,
}: Props) {
  const t = useWords()
  const [dialog, open] = useState<'pick' | 'invite' | 'reply' | null>(null)
  const close = () => open(null)
  const next = nextInPlan(ids, progress)
  const count = ids.filter(id => progress.includes(id)).length
  const title = (id: Topic) => t(...titles[id])
  const mark = next && bookmark(next)
  return (
    <section class="plan-wrap">
      <Back action={home} />
      {bad && (
        <p role="alert" class="warning">
          {t(
            '课单链接不完整。请让家人重发，下面展示的是示例课单。',
            'This plan link is incomplete. Ask for a new link. A sample plan is shown below.',
          )}
        </p>
      )}
      <div class="plan-layout">
        <article class="plan-paper">
          <div class="plan-heading">
            <Patch name="plan" />
            <div>
              <h1>{next ? t('家庭课单', 'Family plan') : t('这份课单练完了！', 'Plan complete!')}</h1>
              <p class="small">
                {t('本次练完 ', 'Completed ')}
                {count} / {ids.length}
              </p>
            </div>
            <button class="icon-text edit-plan blue" onClick={() => open('pick')}>
              <Pencil />
              {t('选课', 'Edit')}
            </button>
          </div>
          <div class="plan-thread" aria-hidden="true">
            {ids.map(id => (
              <i key={id} class={progress.includes(id) ? 'done' : ''} />
            ))}
          </div>
          <ol class="plan-list">
            {ids.map((id, i) => {
              const done = progress.includes(id)
              const resume = bookmark(id)
              return (
                <li key={id}>
                  <button
                    data-topic={id}
                    aria-current={id === next ? 'step' : undefined}
                    onClick={() => start(id)}
                  >
                    <span class={'plan-seq' + (done ? ' done' : '')}>{done ? <Check /> : i + 1}</span>
                    <Badge id={id} />
                    <span class="plan-item">
                      <strong>{title(id)}</strong>
                      <span>
                        {resume
                          ? done
                            ? t('重练到第 ' + (resume.at + 1) + ' 步', 'Retry step ' + (resume.at + 1))
                            : t('继续第 ' + (resume.at + 1) + ' 步', 'Resume step ' + (resume.at + 1))
                          : done
                            ? t('练完了', 'Done')
                            : totals[id] + t(' 步', ' steps')}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ol>
          {next ? (
            <button class="btn primary full plan-start" onClick={() => start(next)}>
              {mark
                ? t('继续第 ' + (mark.at + 1) + ' 步', 'Resume step ' + (mark.at + 1))
                : count
                  ? t('接着练', 'Continue')
                  : t('按顺序练', 'Start the plan')}
              <ArrowRight />
            </button>
          ) : (
            <>
              <button class="btn primary full plan-write" onClick={() => open('reply')}>
                <Mail />
                {t('给家人回句话', 'Write a note')}
              </button>
              <button class="text-btn full start-over" onClick={restart}>
                <RotateCcw />
                {t('整份再练一次', 'Repeat the plan')}
              </button>
            </>
          )}
        </article>
        <aside class="plan-actions">
          <img class="plan-portrait" src={portrait} alt="" width="860" height="716" />
          <h2>{t('和家人一起练', 'Practice together')}</h2>
          <p>
            {t(
              '点「选课」换内容、调顺序。把整份课单发给家人，扫一个码就能练。',
              'Choose Edit to change the order or pick new tasks. One code opens the whole plan.',
            )}
          </p>
          <button class="btn full soft plan-share" onClick={() => open('invite')}>
            <Share2 />
            {t('分享课单', 'Share plan')}
          </button>
          <button class="btn full outline plan-print" onClick={print}>
            <Printer />
            {t('打印步骤图', 'Print guides')}
          </button>
          <button class="btn full outline plan-class" onClick={teach}>
            <Presentation />
            {t('一起讲这份课单', 'Teach this plan')}
          </button>
          <p class="small">
            <ListChecks aria-hidden="true" />
            {t(
              '链接只含课程和顺序。进度只记到这次关页或刷新。',
              'Links include only the tasks in order. Progress clears on reload or close.',
            )}
          </p>
        </aside>
      </div>
      {dialog === 'pick' && (
        <PickPlan
          ids={ids}
          close={close}
          apply={value => {
            close()
            update(value)
          }}
        />
      )}
      {dialog === 'invite' && (
        <Invite
          title={t('分享课单', 'Share plan')}
          detail={ids.map(title).join(' → ')}
          url={planLink(ids, lang, location)}
          poster={{ ids, lang }}
          close={close}
        />
      )}
      {dialog === 'reply' && (
        <Reply
          ids={ids}
          close={close}
          restart={value => {
            close()
            repeat(value)
          }}
        />
      )}
    </section>
  )
}
