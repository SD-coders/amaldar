import { Button } from '../../components/ui/button'
import { Field, PasswordField } from '../../components/ui/field'
import { TextLink } from '../../components/ui/text-link'
import { AuthForm } from './auth-form'
import { FormError } from './form-error'
import { useAuthSubmit } from './use-auth-submit'

export function RegisterForm() {
  const { pending, errors, onSubmit, clearError } = useAuthSubmit('/auth/register')

  return (
    <AuthForm
      title="Регистрация"
      description="Нужны только почта и пароль. Ответы и статистика будут храниться в вашем профиле."
    >
      {/* noValidate: правила проверяет сервер, браузер не показывает свои подсказки */}
      <form class="space-y-6" onSubmit={onSubmit} noValidate aria-label="Создание аккаунта">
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
          placeholder="Придумайте пароль"
          autoComplete="new-password"
          maxLength={128}
          hint="От 8 до 128 символов"
          required
          error={errors.password}
          onInput={() => clearError('password')}
        />

        <FormError message={errors.form} />

        <Button type="submit" class="w-full" disabled={pending}>
          {pending ? 'Создаём аккаунт…' : 'Создать аккаунт'}
        </Button>

        <p class="flex items-center justify-center gap-1 text-label font-medium">
          <span class="text-ink-muted">Уже есть аккаунт?</span>
          <TextLink href="/login">Войти</TextLink>
        </p>
      </form>
    </AuthForm>
  )
}
