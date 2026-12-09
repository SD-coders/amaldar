import { CloseIcon } from '../../components/ui/icons'
import { IconButton } from '../../components/ui/icon-button'
import { Lives } from '../../components/ui/lives'
import { ProgressBar } from '../../components/ui/progress-bar'

type TrainingHeaderProps = {
  solved: number
  lives: number
  maxLives: number
  exampleSeconds: number
  elapsedMs: number
  onClose: () => void
}

function formatSeconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1).replace('.', ',')} с`
}

export function TrainingHeader({
  solved,
  lives,
  maxLives,
  exampleSeconds,
  elapsedMs,
  onClose,
}: TrainingHeaderProps) {
  return (
    <header class="w-full px-4 pt-4 md:mx-auto md:max-w-[1120px] md:px-0 md:pt-6">
      <div class="flex items-center gap-4 md:gap-6">
        <IconButton aria-label="Закрыть тренировку" onClick={onClose}>
          <CloseIcon />
        </IconButton>

        <p class="flex items-center gap-1.5 md:gap-2">
          <span class="text-[13px] leading-[1.45] text-ink-muted md:text-label">Решено</span>
          <span class="font-mono text-[14px] leading-[1.45] text-ink md:text-math-sm">{solved}</span>
        </p>

        <div class="flex-1" />

        <Lives value={lives} max={maxLives} />

        <span class="font-mono text-[16px] font-medium leading-[1.45] text-ink md:w-[72px] md:text-right md:text-xl md:leading-[1.3]">
          {formatSeconds(elapsedMs)}
        </span>
      </div>

      <ProgressBar
        class="mt-3 md:mt-4"
        value={elapsedMs / 1000}
        max={exampleSeconds}
        label="Время на пример"
        smooth={false}
      />
    </header>
  )
}
