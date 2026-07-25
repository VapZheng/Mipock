import { draw } from './deck'
import { canAct, countNotFolded, findNextActor } from './players'
import { awardUncontested, resolveShowdown } from './showdown'
import type { GameState, Rng, Street } from './types'

export function isHandOver(state: GameState): boolean {
  return state.street === 'handOver'
}

export function isBettingRoundComplete(state: GameState): boolean {
  if (countNotFolded(state.players) <= 1) return true
  const contenders = state.players.filter(
    (p) => p.status === 'active' || p.status === 'allIn',
  )
  const someoneCanAct = contenders.some((p) => canAct(p))
  if (!someoneCanAct) return true
  for (const p of state.players) {
    if (p.status !== 'active') continue
    if (p.betThisStreet < state.currentBet) return false
    if (!p.hasActedThisRound) return false
  }
  return true
}

function resetStreetBets(state: GameState): GameState {
  const players = state.players.map((p) => ({
    ...p,
    betThisStreet: 0,
    hasActedThisRound: false,
    mayRaise: p.status === 'active',
  }))
  return {
    ...state,
    players,
    currentBet: 0,
    lastFullRaiseSize: state.bb,
    minRaiseTo: state.bb,
    lastAggressorIndex: null,
  }
}

function firstActorPostFlop(state: GameState): number | null {
  // first active left of button
  return findNextActor(
    {
      ...state,
      currentBet: 0,
      players: state.players.map((p) =>
        p.status === 'active' ? { ...p, hasActedThisRound: false, betThisStreet: 0 } : p,
      ),
    },
    state.buttonIndex,
  )
}

function dealBoard(state: GameState, count: number): GameState {
  let deck = state.deck
  // burn one
  const burn = draw(deck, 1)
  deck = burn.rest
  const dealt = draw(deck, count)
  return {
    ...state,
    deck: dealt.rest,
    communityCards: [...state.communityCards, ...dealt.cards],
  }
}

function advanceStreet(state: GameState): GameState {
  const order: Street[] = ['preflop', 'flop', 'turn', 'river', 'showdown']
  const idx = order.indexOf(state.street as Street)
  if (idx < 0 || state.street === 'showdown' || state.street === 'handOver') {
    return resolveShowdown(state)
  }
  const nextStreet = order[idx + 1]!
  if (nextStreet === 'showdown') {
    return resolveShowdown({ ...state, street: 'showdown' })
  }
  let next = resetStreetBets(state)
  if (nextStreet === 'flop') next = dealBoard(next, 3)
  if (nextStreet === 'turn' || nextStreet === 'river') next = dealBoard(next, 1)
  next = { ...next, street: nextStreet }
  const actor = firstActorPostFlop(next)
  // if nobody can act (all-in), keep dealing
  if (actor === null) {
    return continueAfterAction(next, { next: () => 0 })
  }
  return { ...next, currentActorIndex: actor }
}

export function continueAfterAction(state: GameState, _rng: Rng): GameState {
  if (isHandOver(state)) return state
  if (countNotFolded(state.players) <= 1) {
    return awardUncontested(state)
  }
  if (!isBettingRoundComplete(state)) {
    return state
  }
  // all-in runout: deal remaining streets
  let current = state
  while (!isHandOver(current)) {
    if (countNotFolded(current.players) <= 1) return awardUncontested(current)
    if (!isBettingRoundComplete(current) && current.currentActorIndex !== null) {
      return current
    }
    if (current.street === 'river' || current.street === 'showdown') {
      return resolveShowdown({ ...current, street: 'showdown' })
    }
    current = advanceStreet(current)
    if (!isBettingRoundComplete(current) && current.currentActorIndex !== null) {
      return current
    }
    // if advanced but still all-in, loop
    if (current.currentActorIndex !== null && !isBettingRoundComplete(current)) {
      return current
    }
  }
  return current
}
