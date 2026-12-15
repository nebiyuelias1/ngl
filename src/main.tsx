import '@fontsource-variable/bricolage-grotesque/wght.css'
import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import './styles.css'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <div className="app stack"><h1>Something broke</h1><p>Your training data is still saved on this phone.</p><button className="btn" onClick={() => { location.hash = '/'; location.reload() }}>Reload the app</button></div> : this.props.children
  }
}
registerSW({ immediate: true })
createRoot(document.getElementById('root')!).render(<StrictMode><Guard><App /></Guard></StrictMode>)
