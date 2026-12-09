import type { ComponentChildren, GenericEventHandler, InputHTMLAttributes } from 'preact'
import { useState } from 'preact/hooks'
import { cn } from '../../lib/cn'
import { EyeIcon, EyeOffIcon } from './icons'

type FieldProps = {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  name?: string
  placeholder?: string
  autoComplete?: string
  required?: boolean
  disabled?: boolean
  minLength?: number
  maxLength?: number
  inputMode?: 'text' | 'email' | 'numeric' | 'decimal' | 'tel' | 'url' | 'search'
  value?: string
  onInput?: GenericEventHandler<HTMLInputElement>
  /** Ссылка справа от подписи, например «Забыли пароль?» */
  action?: ComponentChildren
  hint?: string
  error?: string
  /** Кнопка внутри поля, например показать пароль */
  trailing?: ComponentChildren
  class?: string
}

export function Field({
  id,
  label,
  type = 'text',
  action,
  hint,
  error,
  trailing,
  class: className,
  ...props
}: FieldProps) {
  const messageId = `${id}-message`

  return (
    <div class={cn('flex w-full flex-col gap-2', className)}>
      <div class="flex items-center justify-between gap-2">
        <label for={id} class="text-label font-medium text-ink">
          {label}
        </label>
        {action}
      </div>

      <div class="relative">
        {/* Preact типизирует input по значению type, поэтому набор props приводится к общему типу */}
        <input
          {...({
            id,
            type,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error || hint ? messageId : undefined,
            class: cn(
              'h-12 w-full rounded-md border border-line bg-surface px-4 text-body text-ink',
              'placeholder:text-ink-muted focus:border-focus focus:ring-1 focus:ring-focus focus:outline-none',
              error && 'border-danger focus:border-danger focus:ring-danger',
              trailing ? 'pr-12' : undefined,
            ),
            ...props,
          } as InputHTMLAttributes<HTMLInputElement>)}
        />
        {trailing ? <div class="absolute inset-y-0 right-0 flex items-center pr-1.5">{trailing}</div> : null}
      </div>

      {error || hint ? (
        <p id={messageId} class={cn('text-caption', error ? 'text-danger' : 'text-ink-muted')}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  )
}

type PasswordFieldProps = Omit<FieldProps, 'type' | 'trailing'>

export function PasswordField({ autoComplete = 'current-password', ...props }: PasswordFieldProps) {
  const [revealed, setRevealed] = useState(false)

  return (
    <Field
      {...props}
      type={revealed ? 'text' : 'password'}
      autoComplete={autoComplete}
      trailing={
        <button
          type="button"
          class={cn(
            'flex size-9 items-center justify-center rounded-md text-ink-muted transition-colors',
            'hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
          )}
          aria-label={revealed ? 'Скрыть пароль' : 'Показать пароль'}
          aria-pressed={revealed}
          onClick={() => setRevealed((value) => !value)}
        >
          {revealed ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  )
}
