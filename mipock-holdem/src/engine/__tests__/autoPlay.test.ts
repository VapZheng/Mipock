import { describe, expect, it } from 'vitest'
import { decide } from '../../ai/decide'
import { PERSONAS } from '../../ai/personas'
import { applyAction } from '../applyAction'
import { continueAfterAction, isHandOver } from '../continueStreet'
import { createTable } from '../createTable'
import { getLegalActions } from '../legalActions'
import { createSeededRng } from '../rng'
import { startHand } from '../startHand'

describe('autoPlay', () => {
  it('plays 10 hands without chip leak or stuck actors', () => {
    let state = createTable({ seatCount: 4, sb: 5, bb: 10, startingStack: 1000 })
    const rng = createSeededRng(2026)
    for (let hand = 0; hand < 10; hand += 1) {
      // reset stacks each open only first; same table keep stacks
      if (hand === 0) {
        // ok
      }
      // if too many busted, rebuy for test continuity
      if (state.players.filter((p) => p.stack > 0).length < 2) {
        state = {
          ...state,
          players: state.players.map((p) => ({ ...p, stack: 1000 })),
        }
      }
      state = startHand(state, rng)
      let guard = 0
      while (!isHandOver(state) && guard < 500) {
        guard += 1
        if (state.currentActorIndex === null) {
          state = continueAfterAction(state, rng)
          continue
        }
        const player = state.players[state.currentActorIndex]!
        const legal = getLegalActions(state, player.id)
        expect(legal.length).toBeGreaterThan(0)
        const persona = player.isHuman ? PERSONAS.tight : PERSONAS.loose
        const action = decide(state, player.id, persona, rng)
        state = applyAction(state, player.id, action)
        state = continueAfterAction(state, rng)
      }
      expect(isHandOver(state)).toBe(true)
      const total = state.players.reduce((s, p) => s + p.stack, 0)
      expect(total).toBe(4000)
      expect(state.players.every((p) => p.stack >= 0)).toBe(true)
    }
  })
})
