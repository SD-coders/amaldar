import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { Button } from '../../components/ui/button'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { cn } from '../../lib/cn'
import { loadSettings, saveSettings, type TrainingSettings } from './settings'

const secondsOptions = [
  { value: 5, label: '5 с' },
  { value: 10, label: '10 с' },
] as const

const livesOptions = [
  { value: 1, label: '1' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
] as const

type RowProps = {
  title: ComponentChildren
  titleId?: string
  hint: string
  children: ComponentChildren
}

function SettingRow({ title, titleId, hint, children }: RowProps) {
  return (
    <div class="flex flex-col gap-3 border-t border-grid py-5 sm:flex-row sm:items-center sm:gap-6">
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <span id={titleId} class="text-body font-medium text-ink">
          {title}
        </span>
        <span class="text-label text-ink-muted">{hint}</span>
      </div>
      <div class="shrink-0">{children}</div>
    </div>
  )
}

type SwitchProps = {
  checked: boolean
  labelledBy: string
  onChange: (checked: boolean) => void
}

function Switch({ checked, labelledBy, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      class={cn(
        'flex h-6 w-10 items-center rounded-full p-[3px] transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        checked ? 'justify-end bg-accent' : 'justify-start bg-line',
      )}
    >
      <span class="size-[18px] rounded-full bg-surface" />
    </button>
  )
}

function isSame(a: TrainingSettings, b: TrainingSettings) {
  return a.exampleSeconds === b.exampleSeconds && a.lives === b.lives && a.showRecent === b.showRecent
}

export function SettingsCard() {
  const [saved, setSaved] = useState<TrainingSettings>(() => loadSettings())
  const [draft, setDraft] = useState<TrainingSettings>(saved)
  const [justSaved, setJustSaved] = useState(false)

  const changed = !isSame(draft, saved)

  function update(patch: Partial<TrainingSettings>) {
    setDraft({ ...draft, ...patch })
    setJustSaved(false)
  }

  function save() {
    saveSettings(draft)
    setSaved(draft)
    setJustSaved(true)
  }

  return (
    <section
      aria-labelledby="settings-title"
      class="rounded-lg border border-line bg-surface px-5 py-6 sm:px-8"
    >
      <div class="flex flex-col gap-1 pb-5">
        <h2 id="settings-title" class="text-title font-medium text-ink">
          Настройки серии
        </h2>
        <p class="text-label text-ink-muted">Применяются к новым сериям</p>
      </div>

      <SettingRow title="Время на пример" hint="Сколько секунд даётся на один ответ">
        <SegmentedControl
          label="Время на пример"
          mono
          options={[...secondsOptions]}
          value={draft.exampleSeconds}
          onChange={(exampleSeconds) => update({ exampleSeconds })}
        />
      </SettingRow>

      <SettingRow title="Жизней в серии" hint="Ошибка или конец времени снимают одну">
        <SegmentedControl
          label="Жизней в серии"
          mono
          options={[...livesOptions]}
          value={draft.lives}
          onChange={(lives) => update({ lives })}
        />
      </SettingRow>

      <div class="flex items-center gap-6 border-t border-grid py-5">
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <span id="recent-title" class="text-body font-medium text-ink">
            Лента недавних ответов
          </span>
          <span class="text-label text-ink-muted">Показывать решённые примеры под полем ввода</span>
        </div>
        <Switch
          checked={draft.showRecent}
          labelledBy="recent-title"
          onChange={(showRecent) => update({ showRecent })}
        />
      </div>

      <div class="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-grid pt-5">
        <p role="status" class="text-label text-ink-muted">
          {justSaved ? 'Настройки сохранены' : ''}
        </p>
        <Button disabled={!changed} onClick={save}>
          Сохранить
        </Button>
      </div>
    </section>
  )
}

