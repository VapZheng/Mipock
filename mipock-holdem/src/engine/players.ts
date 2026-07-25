import type { GameState, Player } from './types'

export function clonePlayers(players: Player[]): Player[] {
  return players.map((p) => ({
    ...p,
    holeCards: p.holeCards ? p.holeCards.map((c) => ({ ...c })) : null,
  }))
}

export function playerCount(state: GameState): number {
  return state.players.length
}

export function nextIndex(from: number, count: number, step = 1): number {
  return (from + step) % count
}

export function isInHand(player: Player): boolean {
  return player.status === 'active' || player.status === 'allIn'
}

export function canAct(player: Player): boolean {
  return player.status === 'active' && player.stack > 0
}

export function findNextActor(
  state: GameState,
  fromExclusive: number,
): number | null {
  const n = state.players.length
  for (let step = 1; step <= n; step += 1) {
    const idx = (fromExclusive + step) % n
    const player = state.players[idx]!
    if (!canAct(player)) continue
    if (player.betThisStreet < state.currentBet) return idx
    if (!player.hasActedThisRound) return idx
  }
  return null
}

export function countNotFolded(players: Player[]): number {
  return players.filter((p) => p.status !== 'folded' && p.status !== 'sittingOut').length
}
