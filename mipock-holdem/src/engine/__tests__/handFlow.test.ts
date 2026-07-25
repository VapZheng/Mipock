import { describe, expect, it } from 'vitest'
import { applyAction } from '../applyAction'
import { continueAfterAction, isHandOver } from '../continueStreet'
import { createTable } from '../createTable'
import { getLegalActions } from '../legalActions'
import { createSeededRng } from '../rng'
import { startHand } from '../startHand'
import type { GameState, PlayerAction } from '../types'

function act(state: GameState, action: PlayerAction): GameState {
  const idx = state.currentActorIndex
  if (idx === null) throw new Error('no actor')
  const id = state.players[idx]!.id
  const next = applyAction(state, id, action)
  return continueAfterAction(next, createSeededRng(1))
}

function autoOnce(state: GameState, rngSeed: number): GameState {
  let s = state
  let guard = 0
  while (!isHandOver(s) && guard < 200) {
    guard += 1
    const idx = s.currentActorIndex
    if (idx === null) {
      s = continueAfterAction(s, createSeededRng(rngSeed + guard))
      continue
    }
    const p = s.players[idx]!
    const legal = getLegalActions(s, p.id)
    if (legal.length === 0) throw new Error('actor with no legal actions')
    const check = legal.find((a) => a.type === 'check')
    const call = legal.find((a) => a.type === 'call')
    const fold = legal.find((a) => a.type === 'fold')
    let action: PlayerAction
    if (check) action = { type: 'check' }
    else if (call) action = { type: 'call' }
    else if (fold) action = { type: 'fold' }
    else action = { type: 'allIn' }
    s = act(s, action)
  }
  return s
}

describe('handFlow', () => {
  it('posts blinds and deals two cards', () => {
    const table = createTable({ seatCount: 3, sb: 5, bb: 10, startingStack: 1000 })
    const state = startHand(table, createSeededRng(1))
    expect(state.street).toBe('preflop')
    expect(state.players.every((p) => p.holeCards?.length === 2)).toBe(true)
    const sbPlayer = state.players[(state.buttonIndex + 1) % 3]!
    const bbPlayer = state.players[(state.buttonIndex + 2) % 3]!
    expect(sbPlayer.betThisStreet).toBe(5)
    expect(bbPlayer.betThisStreet).toBe(10)
  })

  it('rejects illegal check when facing a bet', () => {
    const table = createTable({ seatCount: 3, sb: 5, bb: 10, startingStack: 1000 })
    const state = startHand(table, createSeededRng(2))
    const actor = state.players[state.currentActorIndex!]!
    expect(() => applyAction(state, actor.id, { type: 'check' })).toThrow()
  })

  it('plays a full hand to handOver with check/call policy', () => {
    const table = createTable({ seatCount: 3, sb: 5, bb: 10, startingStack: 1000 })
    let state = startHand(table, createSeededRng(99))
    state = autoOnce(state, 99)
    expect(state.street).toBe('handOver')
    expect(state.winners).not.toBeNull()
    const total = state.players.reduce((s, p) => s + p.stack, 0)
    expect(total).toBe(3000)
  })

  it('short all-in does not reopen full raise rights', () => {
    // Construct a street manually via play: 3 players, make large raise then short all-in
    const table = createTable({ seatCount: 3, sb: 5, bb: 10, startingStack: 1000 })
    // give p2 short stack by editing after create
    let state = startHand(table, createSeededRng(3))
    // force stacks: actor chain
    // Simpler unit: set custom state fields
    state = {
      ...state,
      street: 'flop',
      communityCards: state.deck.slice(0, 3),
      deck: state.deck.slice(3),
      currentBet: 0,
      minRaiseTo: 10,
      lastFullRaiseSize: 10,
      players: state.players.map((p, i) => ({
        ...p,
        stack: i === 2 ? 15 : 500,
        betThisStreet: 0,
        totalBetThisHand: 0,
        status: 'active' as const,
        hasActedThisRound: false,
        mayRaise: true,
      })),
      currentActorIndex: 0,
    }
    // p0 bets 50 (raise to 50)
    state = applyAction(state, 'p0', { type: 'raise', to: 50 })
    // p1 calls 50
    state = applyAction(state, 'p1', { type: 'call' })
    // p2 all-in 15 (short, not full raise beyond? currentBet 50, p2 all-in to 15 is call short actually)
    // better: p0 checks, p1 raises to 40, p2 all-in 15 before? Let's redo:
    state = {
      ...startHand(table, createSeededRng(4)),
      street: 'flop',
      currentBet: 0,
      minRaiseTo: 10,
      lastFullRaiseSize: 10,
      players: startHand(table, createSeededRng(4)).players.map((p, i) => ({
        ...p,
        stack: i === 1 ? 25 : 500,
        betThisStreet: 0,
        totalBetThisHand: 20,
        status: 'active' as const,
        hasActedThisRound: false,
        mayRaise: true,
      })),
      currentActorIndex: 0,
      communityCards: [
        { rank: 'A', suit: 's' },
        { rank: 'K', suit: 'h' },
        { rank: '2', suit: 'd' },
      ],
    }
    // p0 bets 40
    state = applyAction(state, 'p0', { type: 'raise', to: 40 })
    expect(state.currentBet).toBe(40)
    expect(state.minRaiseTo).toBe(80)
    // p1 all-in 25 (short vs 40) -> to=25, increases from? if bet 0 to 25 while current 40, it's call short not raise
    // For reopen test: p0 checks, p1 bets 20, p2 min-raises... classic:
    // currentBet 0, p0 bets 20 (full), p1 all-in 30 (raiseSize 10 < lastFull 20) => short raise, p2 may call/fold but if p0 already acted?
    state = {
      ...state,
      currentBet: 0,
      minRaiseTo: 10,
      lastFullRaiseSize: 10,
      players: state.players.map((p, i) => ({
        ...p,
        stack: i === 1 ? 30 : 500,
        betThisStreet: 0,
        hasActedThisRound: false,
        mayRaise: true,
        status: 'active' as const,
      })),
      currentActorIndex: 0,
    }
    state = applyAction(state, 'p0', { type: 'raise', to: 20 })
    expect(state.minRaiseTo).toBe(40)
    state = applyAction(state, 'p1', { type: 'allIn' }) // to 30, raiseSize 10 < 20
    expect(state.currentBet).toBe(30)
    // p2 should be able to act; p0 should need to respond but mayRaise false
    const p0 = state.players.find((p) => p.id === 'p0')!
    // After short all-in from p1, p0 has acted with bet 20 < 30 so hasActed false mayRaise false
    expect(p0.mayRaise).toBe(false)
    const legal = getLegalActions(
      { ...state, currentActorIndex: state.players.findIndex((p) => p.id === 'p0') },
      'p0',
    )
    // move actor to p0 if needed
    const actorId = state.players[state.currentActorIndex!]!.id
    if (actorId !== 'p0') {
      // p2 acts first maybe
      const l2 = getLegalActions(state, actorId)
      expect(l2.some((a) => a.type === 'raise')).toBe(false)
    } else {
      expect(legal.some((a) => a.type === 'raise')).toBe(false)
      expect(legal.some((a) => a.type === 'call')).toBe(true)
    }
  })
})
