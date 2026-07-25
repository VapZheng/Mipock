import { getLegalActions } from '../engine/legalActions'
import { evaluateSeven, rankValue } from '../engine/handEval'
import type { Card, GameState, LegalAction, PlayerAction, Rng } from '../engine/types'
import type { Persona } from './personas'

function potSize(state: GameState): number {
  return state.players.reduce((sum, p) => sum + p.totalBetThisHand, 0)
}

function crudeStrength(state: GameState, playerId: string): number {
  const player = state.players.find((p) => p.id === playerId)
  if (!player?.holeCards || player.holeCards.length !== 2) return 0
  const [a, b] = player.holeCards
  const hi = Math.max(rankValue(a!.rank), rankValue(b!.rank))
  const lo = Math.min(rankValue(a!.rank), rankValue(b!.rank))
  const paired = a!.rank === b!.rank
  const suited = a!.suit === b!.suit
  let score = hi / 14
  if (paired) score += 0.45
  if (suited) score += 0.08
  if (hi - lo <= 3) score += 0.05
  if (state.communityCards.length === 5) {
    const seven = evaluateSeven([...player.holeCards, ...state.communityCards] as Card[])
    score = Math.max(score, seven.category / 9)
  }
  return Math.min(1, score)
}

function pickRaiseTo(
  state: GameState,
  raise: Extract<LegalAction, { type: 'raise' }>,
  rng: Rng,
): number {
  const pot = potSize(state)
  const half = Math.floor(pot * 0.5) + state.currentBet
  const potTo = pot + state.currentBet
  const candidates = [raise.minTo, half, potTo, raise.maxTo].map((v) =>
    Math.max(raise.minTo, Math.min(raise.maxTo, v)),
  )
  const uniq = [...new Set(candidates)]
  const idx = Math.floor(rng.next() * uniq.length)
  return uniq[idx]!
}

export function decide(
  state: GameState,
  playerId: string,
  persona: Persona,
  rng: Rng,
): PlayerAction {
  const legal = getLegalActions(state, playerId)
  if (legal.length === 0) {
    throw new Error(`No legal actions for ${playerId}`)
  }
  const strength = crudeStrength(state, playerId)
  const toCall =
    legal.find((a): a is Extract<LegalAction, { type: 'call' }> => a.type === 'call')?.amount ?? 0
  const pot = Math.max(1, potSize(state))
  const potOdds = toCall / (pot + toCall)

  const scores = legal.map((action) => {
    let score = 0
    if (action.type === 'check') score = 0.4 + strength * 0.3
    if (action.type === 'call') {
      score = strength >= potOdds ? 0.45 + strength : persona.vpip * 0.3 - potOdds
    }
    if (action.type === 'fold') score = strength < potOdds * 0.8 ? 0.55 - strength : 0.05
    if (action.type === 'raise') score = strength * persona.aggression + persona.bluff * rng.next()
    if (action.type === 'allIn') {
      score = strength * persona.aggression * 0.5 + (persona.id === 'maniac' ? 0.2 : 0)
    }
    return { action, score: score + rng.next() * 0.05 }
  })
  scores.sort((a, b) => b.score - a.score)
  const best = scores[0]!.action
  if (best.type === 'raise') return { type: 'raise', to: pickRaiseTo(state, best, rng) }
  if (best.type === 'call') return { type: 'call' }
  if (best.type === 'check') return { type: 'check' }
  if (best.type === 'fold') return { type: 'fold' }
  return { type: 'allIn' }
}
