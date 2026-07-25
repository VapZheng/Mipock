import { describe, expect, it } from 'vitest'
import { createDeck, shuffle } from '../deck'
import { createSeededRng } from '../rng'

describe('deck', () => {
  it('creates 52 unique cards', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(52)
    const keys = new Set(deck.map((c) => `${c.rank}${c.suit}`))
    expect(keys.size).toBe(52)
  })

  it('shuffle is deterministic with seeded rng', () => {
    const a = shuffle(createDeck(), createSeededRng(42))
    const b = shuffle(createDeck(), createSeededRng(42))
    expect(a).toEqual(b)
  })

  it('shuffle does not mutate input', () => {
    const original = createDeck()
    const copy = [...original]
    shuffle(original, createSeededRng(1))
    expect(original).toEqual(copy)
  })
})
