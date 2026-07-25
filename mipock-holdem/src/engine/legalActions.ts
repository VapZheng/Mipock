import { canAct } from './players'
import type { GameState, LegalAction, Player } from './types'

export function getLegalActions(state: GameState, playerId: string): LegalAction[] {
  if (state.street === 'handOver' || state.street === 'showdown') return []
  if (state.currentActorIndex === null) return []
  const player = state.players[state.currentActorIndex]
  if (!player || player.id !== playerId) return []
  if (!canAct(player)) return []

  const actions: LegalAction[] = [{ type: 'fold' }]
  const toCall = state.currentBet - player.betThisStreet
  const maxTo = player.betThisStreet + player.stack

  if (toCall <= 0) {
    actions.push({ type: 'check' })
  } else {
    const callAmount = Math.min(toCall, player.stack)
    actions.push({ type: 'call', amount: callAmount })
  }

  if (player.stack > 0) {
    actions.push({ type: 'allIn', amount: player.stack })
  }

  if (player.mayRaise && player.stack > toCall) {
    if (maxTo >= state.minRaiseTo) {
      actions.push({ type: 'raise', minTo: state.minRaiseTo, maxTo })
    } else if (maxTo > player.betThisStreet + Math.max(toCall, 0) && maxTo > state.currentBet) {
      // cannot full min-raise; raise option omitted (use all-in)
    }
  }

  return actions
}

export function assertActionLegal(
  state: GameState,
  playerId: string,
  action: { type: string; to?: number },
): void {
  const legal = getLegalActions(state, playerId)
  const ok = legal.some((a) => {
    if (a.type !== action.type) return false
    if (a.type === 'raise' && action.type === 'raise') {
      const to = action.to
      if (to === undefined) return false
      return to >= a.minTo && to <= a.maxTo
    }
    return true
  })
  if (!ok) {
    throw new Error(`Illegal action ${action.type} for ${playerId}`)
  }
}

export function remainingToCall(player: Player, currentBet: number): number {
  return Math.max(0, currentBet - player.betThisStreet)
}
