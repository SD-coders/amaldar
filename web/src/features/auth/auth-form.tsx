import type { ComponentChildren } from 'preact'
import { Brand } from '../../components/brand'

type AuthFormProps = {
  title: string
  description: string
  children: ComponentChildren
}

export function AuthForm({ title, description, children }: AuthFormProps) {
  return (
    <div class="w-full max-w-[360px] space-y-12">
      <Brand />

      <div class="space-y-8">
        <header class="space-y-2">
          <h1 class="text-display font-medium text-ink">{title}</h1>
          <p class="text-body text-ink-muted">{description}</p>
        </header>

        {children}
      </div>
    </div>
  )
}
