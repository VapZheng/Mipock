import type { GameView } from '../../engine/types'
import { CommunityCards } from './CommunityCards'
import { PotDisplay } from './PotDisplay'
import { SeatView } from './Seat'

export function FeltTable({ view }: { view: GameView }) {
  return (
    <div className="felt-wrap">
      {view.seats.map((seat, index) => (
        <SeatView key={seat.id} seat={seat} index={index} seatCount={view.seats.length} />
      ))}
      <div className="felt-center">
        <CommunityCards cards={view.communityCards} />
        <PotDisplay potTotal={view.potTotal} pots={view.pots} />
        <div style={{ color: 'var(--muted)', fontSize: 12 }}>{view.street}</div>
      </div>
    </div>
  )
}
