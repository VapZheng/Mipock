import type { ReactNode } from 'react'
import { Brand } from './Brand'

export type ScreenId = 'home' | 'setup' | 'table' | 'help'

type Props = {
  screen: ScreenId
  onNavigate: (screen: ScreenId) => void
  children: ReactNode
}

export function AppShell({ screen, onNavigate, children }: Props) {
  return (
    <>
      <div className="bg-layer" aria-hidden="true">
        <div className="bg-glow bg-glow-a" />
        <div className="bg-glow bg-glow-b" />
        <div className="bg-grid" />
        <div className="bg-noise" />
      </div>
      <div className="app-shell">
        <header className="app-header">
          <Brand />
          <nav className="header-nav">
            <button
              type="button"
              className={`nav-link ${screen === 'home' ? 'active' : ''}`}
              onClick={() => onNavigate('home')}
            >
              大厅
            </button>
            <button
              type="button"
              className={`nav-link ${screen === 'setup' ? 'active' : ''}`}
              onClick={() => onNavigate('setup')}
            >
              设置
            </button>
            <button
              type="button"
              className={`nav-link ${screen === 'help' ? 'active' : ''}`}
              onClick={() => onNavigate('help')}
            >
              规则
            </button>
          </nav>
        </header>
        <main className="app-main">{children}</main>
      </div>
    </>
  )
}
