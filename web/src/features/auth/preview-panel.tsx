import type { ComponentChildren } from 'preact'

export function PreviewPanel({ children }: { children: ComponentChildren }) {
  return (
    <div class="flex h-full w-full flex-col justify-center bg-surface px-12 py-16 grid-paper">
      <div class="mx-auto flex w-full max-w-[544px] flex-col gap-8">{children}</div>
    </div>
  )
}
