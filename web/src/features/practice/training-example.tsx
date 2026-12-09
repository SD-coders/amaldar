import type { RefObject } from 'preact'
import { exampleText, type Example } from './example'

type TrainingExampleProps = {
  example: Example
  answer: string
  inputRef: RefObject<HTMLInputElement | null>
  onInput: (value: string) => void
  onSubmit: () => void
  onEscape: () => void
}

export function TrainingExample({
  example,
  answer,
  inputRef,
  onInput,
  onSubmit,
  onEscape,
}: TrainingExampleProps) {
  const task = exampleText(example)

  return (
    <div class="flex flex-col items-center gap-5 md:flex-row md:gap-8">
      <span class="font-mono text-[56px] font-medium leading-[1.15] text-ink md:text-[96px] md:leading-none">
        {task}
      </span>

      <div class="flex items-center md:gap-8">
        <span aria-hidden="true" class="hidden font-mono text-[96px] leading-none text-ink-muted md:inline">
          =
        </span>

        <div class="flex items-center gap-1 md:gap-1.5">
          <span
            aria-hidden="true"
            class="mr-[0.45em] font-mono text-[56px] font-medium leading-[1.15] text-accent md:hidden"
          >
            =
          </span>

          <input
            ref={inputRef}
            value={answer}
            onInput={(event) => onInput(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onSubmit()
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                onEscape()
              }
            }}
            aria-label={`Ответ на пример ${task}`}
            aria-describedby="training-rule"
            inputMode="numeric"
            autoComplete="off"
            spellcheck={false}
            autoFocus
            style={{ width: answer ? `${answer.length}ch` : '0px' }}
            class="min-w-[2px] bg-transparent p-0 font-mono text-[56px] font-medium leading-[1.15] text-accent caret-transparent outline-none md:text-[96px] md:leading-none"
          />

          <span
            aria-hidden="true"
            class="h-12 w-[3px] rounded-sm bg-accent motion-safe:animate-caret md:h-20 md:w-1"
          />
        </div>
      </div>
    </div>
  )
}
