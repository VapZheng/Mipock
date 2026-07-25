import type { PersistedMeta } from '../persistence'
import { Button } from '../components/Button'
import { Panel } from '../components/Panel'

export function HomePage({
  meta,
  onStart,
  onHelp,
}: {
  meta: PersistedMeta
  onStart: () => void
  onHelp: () => void
}) {
  return (
    <div className="home-layout">
      <Panel>
        <div className="hero-title">Mipock</div>
        <p className="hero-sub">水墨金漆练习桌 · 无限注德州 · 1 人 vs AI</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button variant="primary" size="lg" onClick={onStart}>
            入座开打
          </Button>
          <Button onClick={onHelp}>玩法说明</Button>
        </div>
      </Panel>
      <Panel>
        <div className="side-title">战绩与设置</div>
        <div className="stat-grid">
          <div className="stat-card">
            <span>总局数</span>
            <strong>{meta.stats.handsPlayed}</strong>
          </div>
          <div className="stat-card">
            <span>胜局</span>
            <strong>{meta.stats.handsWon}</strong>
          </div>
        </div>
        <div style={{ marginTop: 12, color: 'var(--muted)', fontSize: 13, lineHeight: 1.6 }}>
          <div>人数：{meta.settings.seatCount}</div>
          <div>
            盲注：{meta.settings.sb}/{meta.settings.bb}
          </div>
          <div>起始筹码：{meta.settings.startingStack}</div>
          <div>AI：{meta.settings.aiStyle}</div>
          <div style={{ marginTop: 8 }}>刷新会结束进行中的一手；设置与战绩会保留。</div>
        </div>
      </Panel>
    </div>
  )
}
