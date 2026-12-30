import { House, Sun } from 'lucide-preact'
import { useWords } from './ui.tsx'
import type { Group } from './model.ts'

export type CollectionProps = { group: Group; choose: (group: Group) => void }

export function Collection({ group, choose }: CollectionProps) {
  const t = useWords()
  return (
    <div class="collection-switch" role="group" aria-label={t('选择练习场景', 'Practice sets')}>
      <button class="daily-tab" aria-pressed={group === 'daily'} onClick={() => choose('daily')}>
        <House aria-hidden="true" />
        {t('在家练', 'At home')}
      </button>
      <button class="outing-tab" aria-pressed={group === 'outing'} onClick={() => choose('outing')}>
        <Sun aria-hidden="true" />
        {t('出门练', 'Going out')}
      </button>
    </div>
  )
}
