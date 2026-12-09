import { Button, ButtonLink } from '../../components/ui/button'
import { Field, PasswordField } from '../../components/ui/field'
import { TextLink } from '../../components/ui/text-link'
import { AuthForm } from './auth-form'
import { FormError } from './form-error'
import { useAuthSubmit } from './use-auth-submit'

export function LoginForm() {
  const { pending, errors, onSubmit, clearError } = useAuthSubmit('/auth/login')

  return (
    <AuthForm
      title="Вход"
      description="Войдите, чтобы сохранять ответы и видеть ошибки и время по каждой операции"
    >
      {/* noValidate: правила проверяет сервер, браузер не показывает свои подсказки */}
      <form class="space-y-6" onSubmit={onSubmit} noValidate aria-label="Вход в аккаунт">
        <Field
          id="email"
          name="email"
          type="email"
          label="Эл. почта"
          placeholder="name@example.com"
          autoComplete="email"
          maxLength={254}
          required
          error={errors.email}
          onInput={() => clearError('email')}
        />

        <PasswordField
          id="password"
          name="password"
          label="Пароль"
          placeholder="Введите пароль"
          autoComplete="current-password"
          maxLength={128}
          required
          error={errors.password}
          onInput={() => clearError('password')}
        />

        <FormError message={errors.form} />

        <div class="space-y-3">
          <Button type="submit" class="w-full" disabled={pending}>
            {pending ? 'Входим…' : 'Войти'}
          </Button>
          <ButtonLink variant="secondary" href="/practice" class="w-full">
            Тренироваться без входа
          </ButtonLink>
        </div>

        <p class="flex items-center justify-center gap-1 text-label font-medium">
          <span class="text-ink-muted">Нет аккаунта?</span>
          <TextLink href="/register">Создать</TextLink>
        </p>
      </form>
    </AuthForm>
  )
}
