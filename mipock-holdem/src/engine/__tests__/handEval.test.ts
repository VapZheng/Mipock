import { describe, expect, it } from 'vitest'
import { evaluateSeven, compareHands, describeHand } from '../handEval'
import type { Card } from '../types'

const C = (s: string): Card => ({ rank: s[0] as Card['rank'], suit: s[1] as Card['suit'] })

describe('handEval', () => {
  it('ranks royal flush over straight flush', () => {
    const royal = evaluateSeven(['As', 'Ks', 'Qs', 'Js', 'Ts', '2d', '3c'].map(C))
    const sf = evaluateSeven(['9s', '8s', '7s', '6s', '5s', '2d', '3c'].map(C))
    expect(compareHands(royal, sf)).toBeGreaterThan(0)
    expect(describeHand(royal)).toMatch(/皇家同花顺/)
  })

  it('treats A2345 as wheel straight', () => {
    const wheel = evaluateSeven(['As', '2d', '3c', '4h', '5s', '9d', '9c'].map(C))
    expect(describeHand(wheel)).toMatch(/顺子/)
    const aceHigh = evaluateSeven(['As', 'Kd', 'Qc', 'Jh', 'Ts', '2d', '3c'].map(C))
    expect(compareHands(aceHigh, wheel)).toBeGreaterThan(0)
  })

  it('compares pairs with kickers', () => {
    const a = evaluateSeven(['As', 'Ad', 'Kd', '7c', '4h', '3s', '2d'].map(C))
    const b = evaluateSeven(['As', 'Ad', 'Qd', '7c', '4h', '3s', '2d'].map(C))
    expect(compareHands(a, b)).toBeGreaterThan(0)
  })

  it('detects full house vs flush', () => {
    const boat = evaluateSeven(['As', 'Ad', 'Ac', 'Kd', 'Ks', '2c', '3d'].map(C))
    const flush = evaluateSeven(['As', 'Ks', '9s', '7s', '2s', '3d', '4c'].map(C))
    expect(compareHands(boat, flush)).toBeGreaterThan(0)
  })
})
