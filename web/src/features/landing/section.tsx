import type { ComponentChildren } from 'preact'
import { cn } from '../../lib/cn'

// Общая колонка контента: 1120 px по центру, на узких экранах с полями
export const container = 'mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 xl:px-0'

type EyebrowProps = {
  children: ComponentChildren
  class?: string
}

// Короткая моно-подпись над заголовком раздела
export function Eyebrow({ children, class: className }: EyebrowProps) {
  return <p class={cn('font-mono text-caption text-accent', className)}>{children}</p>
}

type HeadingProps = {
  id?: string
  children: ComponentChildren
  class?: string
}

export function SectionHeading({ id, children, class: className }: HeadingProps) {
  return (
    <h2 id={id} class={cn('text-[32px] leading-10 font-medium text-ink sm:text-[44px] sm:leading-12', className)}>
      {children}
    </h2>
  )
}
