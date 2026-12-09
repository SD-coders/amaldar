import { usePageTitle } from '../../lib/use-page-title'
import { AuthLayout } from './auth-layout'
import { LoginForm } from './login-form'
import { PracticePreview } from './practice-preview'

export function LoginPage() {
  usePageTitle('Вход — amaldar')

  return (
    <AuthLayout preview={<PracticePreview />}>
      <LoginForm />
    </AuthLayout>
  )
}
