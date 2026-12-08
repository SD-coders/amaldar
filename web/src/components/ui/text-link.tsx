import type { AnchorHTMLAttributes } from 'preact'
import { cn } from '../../lib/cn'

type TextLinkProps = AnchorHTMLAttributes<HTMLAnchorElement>

export function TextLink({ class: className, ...props }: TextLinkProps) {
  return (
    <a
      class={cn(
        'rounded-sm font-medium text-accent underline-offset-4 hover:underline',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        className,
      )}
      {...props}
    />
  )
}
