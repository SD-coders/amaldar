import { useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { api, ApiError } from '../../lib/api'
import { setUser, type User } from './session'

export type AuthErrors = {
  email?: string
  password?: string
  // Ошибка, которая не относится к одному полю.
  form?: string
}

function errorsFor(error: unknown): AuthErrors {
  const code = error instanceof ApiError ? error.code : 'unexpected_response'
  switch (code) {
    case 'invalid_email':
      return { email: 'Введите адрес вида name@example.com' }
    case 'email_taken':
      return { email: 'Этот адрес уже зарегистрирован' }
    case 'invalid_password':
      return { password: 'Пароль должен быть от 8 до 128 символов' }
    case 'invalid_credentials':
      // Не уточняем, что именно неверно, чтобы по ответу нельзя было узнать,
      // зарегистрирован ли адрес.
      return { form: 'Неверная почта или пароль' }
    case 'network_error':
      return { form: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз' }
    default:
      return { form: 'Что-то пошло не так. Попробуйте ещё раз' }
  }
}

export function useAuthSubmit(path: '/auth/login' | '/auth/register') {
  const { route } = useLocation()
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState<AuthErrors>({})

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (pending) {
      return
    }
    const data = new FormData(event.currentTarget as HTMLFormElement)
    setPending(true)
    setErrors({})
    try {
      const user = await api.post<User>(path, {
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
      })
      setUser(user)
      route('/app', true)
    } catch (error) {
      setErrors(errorsFor(error))
      setPending(false)
    }
  }

  // Когда пользователь правит поле, его ошибка и общая ошибка формы устарели.
  function clearError(field: 'email' | 'password') {
    setErrors((current) => (current[field] || current.form ? { ...current, [field]: undefined, form: undefined } : current))
  }

  return { pending, errors, onSubmit, clearError }
}
