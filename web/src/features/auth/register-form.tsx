import { Button } from '../../components/ui/button'
import { Field, PasswordField } from '../../components/ui/field'
import { TextLink } from '../../components/ui/text-link'
import { AuthForm } from './auth-form'

export function RegisterForm() {
  return (
    <AuthForm
      title="Регистрация"
      description="Нужны только почта и пароль. Ответы и статистика будут храниться в вашем профиле."
    >
      {/* Логики регистрации пока нет: отправка формы не уходит на сервер */}
      <form
        class="space-y-6"
        onSubmit={(event) => event.preventDefault()}
        aria-label="Создание аккаунта"
      >
        <Field
          id="email"
          name="email"
          type="email"
          label="Эл. почта"
          placeholder="name@example.com"
          autoComplete="email"
          required
        />

        <PasswordField
          id="password"
          name="password"
          label="Пароль"
          placeholder="Придумайте пароль"
          autoComplete="new-password"
          minLength={8}
          hint="Не короче 8 символов"
          required
        />

        <Button type="submit" class="w-full">
          Создать аккаунт
        </Button>

        <p class="flex items-center justify-center gap-1 text-label font-medium">
          <span class="text-ink-muted">Уже есть аккаунт?</span>
          <TextLink href="/login">Войти</TextLink>
        </p>
      </form>
    </AuthForm>
  )
}
