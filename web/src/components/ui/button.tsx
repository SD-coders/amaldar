import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'preact'
import { cn } from '../../lib/cn'

type ButtonVariant = 'primary' | 'secondary'

const base =
  'inline-flex h-12 items-center justify-center rounded-md px-6 text-base font-medium transition-colors ' +
  'disabled:pointer-events-none disabled:opacity-45 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-line bg-surface text-accent hover:bg-subtle',
}

function buttonClass(variant: ButtonVariant = 'primary', className?: unknown) {
  return cn(base, variants[variant], className)
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}

export function Button({ variant = 'primary', type = 'button', class: className, ...props }: ButtonProps) {
  return <button type={type} class={buttonClass(variant, className)} {...props} />
}

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant
}

export function ButtonLink({ variant = 'primary', class: className, ...props }: ButtonLinkProps) {
  return <a class={buttonClass(variant, className)} {...props} />
}
