import { LocationProvider, Route, Router } from 'preact-iso'
import { LoginPage } from './features/auth/login-page'
import { RegisterPage } from './features/auth/register-page'
import { HomePage } from './features/home/home-page'
import { NotFoundPage } from './features/not-found/not-found-page'
import { TrainingPage } from './features/practice/training-page'

export function App() {
  return (
    <LocationProvider>
      <Router>
        <Route path="/" component={HomePage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/practice" component={TrainingPage} />
        <Route default component={NotFoundPage} />
      </Router>
    </LocationProvider>
  )
}
