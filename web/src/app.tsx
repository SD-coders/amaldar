import { LocationProvider, Route, Router } from 'preact-iso'
import { RequireGuest, RequireUser } from './features/auth/guards'
import { LoginPage } from './features/auth/login-page'
import { RegisterPage } from './features/auth/register-page'
import { HistoryPage } from './features/history/history-page'
import { HomePage } from './features/home/home-page'
import { LandingPage } from './features/landing/landing-page'
import { NotFoundPage } from './features/not-found/not-found-page'
import { TrainingPage } from './features/practice/training-page'
import { EditProfilePage } from './features/profile/edit-profile-page'
import { ProfilePage } from './features/profile/profile-page'
import { TablePage } from './features/table/table-page'

// Лендинг живёт на /, приложение на /app. Поэтому страница не зависит от
// сессии и не перерисовывается, когда сессия догрузилась.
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

const History = () => (
  <RequireUser>
    <HistoryPage />
  </RequireUser>
)

const Table = () => (
  <RequireUser>
    <TablePage />
  </RequireUser>
)

const Profile = () => (
  <RequireUser>
    <ProfilePage />
  </RequireUser>
)

const EditProfile = () => (
  <RequireUser>
    <EditProfilePage />
  </RequireUser>
)

export function App() {
  return (
    <LocationProvider>
      <Router>
        <Route path="/" component={LandingPage} />
        <Route path="/app" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/history" component={History} />
        <Route path="/table" component={Table} />
        <Route path="/profile" component={Profile} />
        <Route path="/profile/edit" component={EditProfile} />
        {/* Тренировка открыта и гостям, и вошедшим */}
        <Route path="/practice" component={TrainingPage} />
        <Route default component={NotFoundPage} />
      </Router>
    </LocationProvider>
  )
}
