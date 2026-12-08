import type { ButtonHTMLAttributes } from 'preact'
import { cn } from '../../lib/cn'

type KeyProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  accent?: boolean
}

export function Key({ accent = false, type = 'button', class: className, ...props }: KeyProps) {
  return (
    <button
      type={type}
      class={cn(
        'flex h-14 flex-1 items-center justify-center rounded-md border font-mono text-math-md font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        accent
          ? 'border-accent bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover'
          : 'border-line bg-surface text-ink hover:bg-subtle active:border-focus active:bg-subtle',
        className,
      )}
      {...props}
    />
  )
}
