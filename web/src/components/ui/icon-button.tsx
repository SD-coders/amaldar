import type { ButtonHTMLAttributes } from 'preact'
import { cn } from '../../lib/cn'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

export function IconButton({ type = 'button', class: className, ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      class={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-muted transition-colors',
        'hover:bg-subtle hover:text-ink active:border-focus',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        className,
      )}
      {...props}
    />
  )
}
