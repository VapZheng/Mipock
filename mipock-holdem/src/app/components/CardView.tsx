import type { Card } from '../../engine/types'

const SUIT_GLYPH: Record<Card['suit'], string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
}

export function CardView({
  card,
  small = false,
}: {
  card: Card | 'back' | null
  small?: boolean
}) {
  if (card === null) {
    return <div className={`card-view empty ${small ? 'small' : ''}`} />
  }
  if (card === 'back') {
    return <div className={`card-view back ${small ? 'small' : ''}`}>弥</div>
  }
  const red = card.suit === 'h' || card.suit === 'd'
  return (
    <div className={`card-view ${red ? 'red' : ''} ${small ? 'small' : ''}`}>
      <span>
        {card.rank}
        {SUIT_GLYPH[card.suit]}
      </span>
    </div>
  )
}
