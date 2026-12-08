import { usePageTitle } from '../../lib/use-page-title'
import { AuthLayout } from './auth-layout'
import { ProfilePreview } from './profile-preview'
import { RegisterForm } from './register-form'

export function RegisterPage() {
  usePageTitle('Регистрация — amaldar')

  return (
    <AuthLayout preview={<ProfilePreview />}>
      <RegisterForm />
    </AuthLayout>
  )
}
