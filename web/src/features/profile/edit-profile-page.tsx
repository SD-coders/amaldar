import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { AppHeader } from '../../components/app-header'
import { Avatar } from '../../components/avatar'
import { Button, ButtonLink } from '../../components/ui/button'
import { Field } from '../../components/ui/field'
import { api, ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { usePageTitle } from '../../lib/use-page-title'
import { FormError } from '../auth/form-error'
import { clearUser, session, setUser, type User } from '../auth/session'
import { avatars } from './avatars'
import { displayName } from './display-name'

type Errors = {
  name?: string
  nickname?: string
  // Ошибка, которая не относится к одному полю.
  form?: string
}

function errorsFor(code: string): Errors {
  switch (code) {
    case 'invalid_name':
      return { name: 'Имя должно быть не длиннее 40 символов' }
    case 'invalid_nickname':
      return { nickname: 'От 3 до 20 символов: латинские буквы, цифры и _' }
    case 'nickname_taken':
      return { nickname: 'Этот никнейм уже занят' }
    case 'network_error':
      return { form: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз' }
    default:
      return { form: 'Не удалось сохранить. Попробуйте ещё раз' }
  }
}

export function EditProfilePage() {
  usePageTitle('Редактирование профиля — amaldar')
  const current = session.value
  // Страница стоит под RequireUser, проверка нужна для типов.
  if (current.status !== 'user') return null

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />
      <main class="mx-auto flex w-full max-w-[640px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6">
        <h1 class="text-display font-medium text-ink">Редактирование профиля</h1>
        <EditProfileForm user={current.user} />
      </main>
    </div>
  )
}

function EditProfileForm({ user }: { user: User }) {
  const { route } = useLocation()
  const [name, setName] = useState(user.name ?? '')
  const [nickname, setNickname] = useState(user.nickname ?? '')
  const [avatar, setAvatar] = useState(user.avatar ?? '')
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const preview = displayName({ name: name.trim(), nickname: nickname.trim(), email: user.email })

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setErrors({})
    try {
      setUser(await api.patch<User>('/profile', { name, nickname, avatar }))
      route('/profile')
    } catch (error) {
      const code = error instanceof ApiError ? error.code : 'unexpected_response'
      // Сессия истекла: RequireUser сам уведёт на вход.
      if (code === 'authentication_required') clearUser()
      setErrors(errorsFor(code))
      setPending(false)
    }
  }

  return (
    // noValidate: правила проверяет сервер, браузер не показывает свои подсказки
    <form
      noValidate
      onSubmit={handleSubmit}
      class="flex flex-col gap-6 rounded-lg border border-line bg-surface px-5 py-6 sm:px-8"
    >
      <div class="flex items-center gap-4">
        <Avatar emoji={avatar} name={preview} size="lg" />
        <div class="flex min-w-0 flex-col gap-1">
          <span class="truncate text-title font-medium text-ink">{preview}</span>
          {user.email && user.email !== preview ? (
            <span class="truncate text-label text-ink-muted">{user.email}</span>
          ) : null}
        </div>
      </div>

      <fieldset class="flex flex-col gap-2">
        <legend class="mb-2 text-label font-medium text-ink">Аватар</legend>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2">
          <AvatarOption value="" label="Первая буква" checked={avatar === ''} onSelect={setAvatar}>
            <span class="text-body font-medium text-accent">{(Array.from(preview)[0] ?? '').toUpperCase()}</span>
          </AvatarOption>
          {avatars.map(({ emoji, label }) => (
            <AvatarOption key={emoji} value={emoji} label={label} checked={avatar === emoji} onSelect={setAvatar}>
              {emoji}
            </AvatarOption>
          ))}
        </div>
      </fieldset>

      <Field
        id="name"
        name="name"
        label="Имя"
        autoComplete="name"
        maxLength={40}
        value={name}
        hint="До 40 символов, можно не заполнять"
        error={errors.name}
        onInput={(event) => {
          setName(event.currentTarget.value)
          setErrors({})
        }}
      />

      <Field
        id="nickname"
        name="nickname"
        label="Никнейм"
        autoComplete="nickname"
        maxLength={20}
        value={nickname}
        hint="От 3 до 20 символов: латинские буквы, цифры и _. Можно не заполнять"
        error={errors.nickname}
        onInput={(event) => {
          setNickname(event.currentTarget.value)
          setErrors({})
        }}
      />

      <FormError message={errors.form} />

      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink variant="secondary" href="/profile">
          Отмена
        </ButtonLink>
        <Button type="submit" disabled={pending}>
          {pending ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </div>
    </form>
  )
}

type AvatarOptionProps = {
  value: string
  label: string
  checked: boolean
  onSelect: (value: string) => void
  children: ComponentChildren
}

// Настоящий radio под плиткой: стрелки и экранный диктор работают без своего кода.
function AvatarOption({ value, label, checked, onSelect, children }: AvatarOptionProps) {
  return (
    <label
      title={label}
      class={cn(
        'relative flex h-11 cursor-pointer items-center justify-center rounded-md border text-[24px] leading-none transition-colors',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
        checked ? 'border-accent bg-subtle ring-1 ring-accent' : 'border-line hover:bg-subtle',
      )}
    >
      <input
        type="radio"
        name="avatar"
        value={value}
        checked={checked}
        aria-label={label}
        onChange={() => onSelect(value)}
        class="sr-only"
      />
      <span aria-hidden="true">{children}</span>
    </label>
  )
}
