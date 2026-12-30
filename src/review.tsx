import { cueStyle } from './cues.ts'
import { useState } from 'preact/hooks'
import { Check, ImageDown, Play, RotateCcw } from 'lucide-preact'
import { Dialog, useWords } from './ui.tsx'
import { detailCrop, reviewLesson } from './rehearsal.ts'
import type { Lesson, Step } from './model.ts'

export function CloseUp({ step }: { step: Step }) {
  const c = detailCrop(step)
  return (
    <span class="lens-inner" aria-hidden="true">
      <img
        src={step.src}
        alt=""
        draggable={false}
        style={{
          width: (step.w / c.w) * 100 + '%',
          height: (step.h / c.h) * 100 + '%',
          left: (-c.x / c.w) * 100 + '%',
          top: (-c.y / c.h) * 100 + '%',
        }}
      />
      <span
        class="ring"
        style={{ ...cueStyle(step, c), left: c.atX * 100 + '%', top: c.atY * 100 + '%' }}
      />
    </span>
  )
}

type Props = {
  lesson: Lesson
  tricky: number[]
  close: () => void
  practice: (steps: number[]) => void
  card: (value: Lesson) => void
}

export function Review({ lesson, tricky, close, practice, card }: Props) {
  const t = useWords()
  const [picked, setPicked] = useState(() => lesson.steps.map((_, n) => tricky.includes(n)))
  const selected = picked.flatMap((active, i) => (active ? [i] : []))
  const count = selected.length
  const all = count === lesson.steps.length
  return (
    <Dialog title={t('挑几步复习', 'Choose steps to review')} close={close}>
      <div class="review-picker">
        <div class="picker-summary">
          <p>
            {tricky.length
              ? t('已勾选点错、请人帮忙或代点的步骤。', 'Missed steps and steps with help are selected.')
              : t('选想再练的步骤，可以跳着选。', 'Pick any steps to try again.')}
          </p>
          <button type="button" class="text-btn" onClick={() => setPicked(picked.map(() => !all))}>
            {all ? t('全不选', 'Clear all') : t('全选', 'Select all')}
          </button>
        </div>
        <div class="pick-list">
          {lesson.steps.map((step, n) => (
            <label key={n} class={'pick-step' + (picked[n] ? ' chosen' : '')}>
              <input
                type="checkbox"
                checked={picked[n]}
                onChange={() => setPicked(picked.map((value, i) => (n === i ? !value : value)))}
              />
              <span aria-hidden="true" class="tick-box">
                {picked[n] && <Check />}
              </span>
              <span class="step-caption">
                <small>
                  {t('第 ' + (n + 1) + ' 步', 'Step ' + (n + 1))}
                  {tricky.includes(n) && <span>{t('建议复习', 'Suggested')}</span>}
                </small>
                <strong dir="auto" lang={lesson.lang}>
                  {step.text}
                </strong>
              </span>
              <CloseUp step={step} />
            </label>
          ))}
        </div>
        <div class="picker-actions">
          <button class="btn primary full" disabled={!count} onClick={() => practice(selected)}>
            {count ? <Play /> : <RotateCcw />}
            {count
              ? t(
                  '单练选中的 ' + count + ' 步',
                  'Practice ' + count + (count === 1 ? ' step' : ' steps'),
                )
              : t('请先选择步骤', 'Select steps first')}
          </button>
          <button
            class="btn soft full"
            disabled={!count}
            onClick={() => card(reviewLesson(lesson, selected))}
          >
            <ImageDown />
            {t('做成复习图', 'Make a review card')}
          </button>
          <p class="small">
            {t(
              '复习图只包含选中的步骤。保存原图，下次打开还能练。',
              'Only the steps you pick go on the card. Save the PNG to practice later.',
            )}
          </p>
        </div>
      </div>
    </Dialog>
  )
}
