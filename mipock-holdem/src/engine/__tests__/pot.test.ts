import { describe, expect, it } from 'vitest'
import { buildSidePots } from '../pot'
import type { Player } from '../types'

function p(id: string, total: number, status: Player['status']): Player {
  return {
    id,
    name: id,
    isHuman: false,
    stack: 0,
    holeCards: null,
    betThisStreet: 0,
    totalBetThisHand: total,
    status,
    hasActedThisRound: true,
    mayRaise: true,
  }
}

describe('buildSidePots', () => {
  it('splits main and side pot for uneven all-ins', () => {
    const players = [p('a', 50, 'allIn'), p('b', 100, 'allIn'), p('c', 100, 'folded')]
    const pots = buildSidePots(players)
    expect(pots).toHaveLength(2)
    expect(pots[0]).toEqual({ amount: 150, eligiblePlayerIds: ['a', 'b'] })
    expect(pots[1]).toEqual({ amount: 100, eligiblePlayerIds: ['b'] })
  })

  it('folded chips stay in pot but not eligible', () => {
    const players = [p('a', 100, 'active'), p('b', 100, 'folded')]
    const pots = buildSidePots(players)
    expect(pots).toEqual([{ amount: 200, eligiblePlayerIds: ['a'] }])
  })
})
