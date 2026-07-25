import type { GameView } from '../../engine/types'
import { CardView } from './CardView'

const SEAT_POS: Record<number, Array<{ left: string; top: string }>> = {
  3: [
    { left: '50%', top: '82%' },
    { left: '18%', top: '35%' },
    { left: '82%', top: '35%' },
  ],
  4: [
    { left: '50%', top: '84%' },
    { left: '14%', top: '50%' },
    { left: '50%', top: '14%' },
    { left: '86%', top: '50%' },
  ],
  5: [
    { left: '50%', top: '86%' },
    { left: '16%', top: '62%' },
    { left: '22%', top: '22%' },
    { left: '78%', top: '22%' },
    { left: '84%', top: '62%' },
  ],
  6: [
    { left: '50%', top: '88%' },
    { left: '14%', top: '68%' },
    { left: '14%', top: '28%' },
    { left: '50%', top: '12%' },
    { left: '86%', top: '28%' },
    { left: '86%', top: '68%' },
  ],
}

type SeatInfo = GameView['seats'][number]

export function SeatView({
  seat,
  index,
  seatCount,
}: {
  seat: SeatInfo
  index: number
  seatCount: number
}) {
  const pos = (SEAT_POS[seatCount] ?? SEAT_POS[6])![index] ?? { left: '50%', top: '50%' }
  const cls = [
    'seat',
    seat.isActor ? 'actor' : '',
    seat.status === 'folded' ? 'folded' : '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div className={cls} style={{ left: pos.left, top: pos.top }}>
      <div className="seat-name">
        {seat.name}
        {seat.isButton ? ' · D' : ''}
      </div>
      <div className="seat-stack">{seat.stack}</div>
      <div className="seat-bet">{seat.betThisStreet > 0 ? `注 ${seat.betThisStreet}` : ' '}</div>
      <div className="seat-cards">
        {seat.displayCards.map((c, i) => (
          <CardView key={i} card={c} small />
        ))}
      </div>
      {seat.status === 'allIn' && <div className="badge">全下</div>}
    </div>
  )
}
