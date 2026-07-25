import type { Pot } from '../../engine/types'

export function PotDisplay({ potTotal, pots }: { potTotal: number; pots: Pot[] }) {
  return (
    <div>
      <div className="pot-label">底池 {potTotal}</div>
      {pots.length > 1 && (
        <div style={{ color: 'var(--muted)', fontSize: 12 }}>
          {pots.map((p, i) => (
            <div key={i}>
              池{i + 1}: {p.amount}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
