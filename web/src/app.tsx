import { LocationProvider, Route, Router } from 'preact-iso'
import { RequireGuest, RequireUser } from './features/auth/guards'
import { LoginPage } from './features/auth/login-page'
import { RegisterPage } from './features/auth/register-page'
import { HomePage } from './features/home/home-page'
import { NotFoundPage } from './features/not-found/not-found-page'
import { TrainingPage } from './features/practice/training-page'

const Home = () => (
  <RequireUser>
    <HomePage />
  </RequireUser>
)

const Login = () => (
  <RequireGuest>
    <LoginPage />
  </RequireGuest>
)

const Register = () => (
  <RequireGuest>
    <RegisterPage />
  </RequireGuest>
)

export function App() {
  return (
    <LocationProvider>
      <Router>
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        {/* Тренировка открыта и гостям, и вошедшим */}
        <Route path="/practice" component={TrainingPage} />
        <Route default component={NotFoundPage} />
      </Router>
    </LocationProvider>
  )
}
