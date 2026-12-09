import { render } from 'preact'
import { App } from './app'
import { loadSession } from './features/auth/session'
import './index.css'

loadSession()
render(<App />, document.getElementById('app')!)
