import { RANKS, SUITS } from './constants'
import type { Card, Rng } from './types'

export function createDeck(): Card[] {
  const cards: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({ rank, suit })
    }
  }
  return cards
}

export function shuffle(deck: Card[], rng: Rng): Card[] {
  const next = [...deck]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1))
    const tmp = next[i]!
    next[i] = next[j]!
    next[j] = tmp
  }
  return next
}

export function draw(deck: Card[], count: number): { cards: Card[]; rest: Card[] } {
  if (count > deck.length) {
    throw new Error(`Cannot draw ${count} from deck of ${deck.length}`)
  }
  return { cards: deck.slice(0, count), rest: deck.slice(count) }
}
