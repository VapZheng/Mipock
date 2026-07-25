import type { Card } from '../../engine/types'
import { CardView } from './CardView'

export function CommunityCards({ cards }: { cards: Array<Card | null> }) {
  return (
    <div className="community">
      {cards.map((card, i) => (
        <CardView key={i} card={card} />
      ))}
    </div>
  )
}
