import { useState } from 'react'
import { AppShell, type ScreenId } from './app/components/AppShell'
import { Toast } from './app/components/Toast'
import { HelpPage } from './app/pages/HelpPage'
import { HomePage } from './app/pages/HomePage'
import { SetupPage } from './app/pages/SetupPage'
import { TablePage } from './app/pages/TablePage'
import { useGameSession } from './app/useGameSession'
import './styles/tokens.css'
import './styles/shell.css'
import './styles/pages.css'
import './styles/table.css'

export default function App() {
  const session = useGameSession()
  const [screen, setScreen] = useState<ScreenId>('home')

  const navigate = (next: ScreenId) => {
    if (next !== 'table') {
      // leaving table intentionally only via leave/back flows for setup/home
    }
    setScreen(next)
  }

  return (
    <AppShell screen={screen} onNavigate={navigate}>
      {screen === 'home' && (
        <HomePage
          meta={session.meta}
          onStart={() => setScreen('setup')}
          onHelp={() => setScreen('help')}
        />
      )}
      {screen === 'setup' && (
        <SetupPage
          meta={session.meta}
          onBack={() => setScreen('home')}
          onStart={(config, style) => {
            session.startTable(config, style)
            setScreen('table')
          }}
        />
      )}
      {screen === 'table' && <TablePage session={session} />}
      {screen === 'help' && <HelpPage />}
      {session.error && <Toast message={session.error} onClose={session.clearError} />}
    </AppShell>
  )
}
