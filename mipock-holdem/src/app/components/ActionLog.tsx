import type { ActionLogEntry } from '../../engine/types'

export function ActionLog({ entries }: { entries: ActionLogEntry[] }) {
  const recent = entries.slice(-30).reverse()
  return (
    <div className="panel">
      <div className="side-title">行动日志</div>
      <div className="action-log">
        {recent.length === 0 && <div>暂无行动</div>}
        {recent.map((e, i) => (
          <div key={`${e.handId}-${i}`}>
            [{e.street}] {e.playerName} {e.action.type}
            {e.amount !== undefined ? ` ${e.amount}` : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
