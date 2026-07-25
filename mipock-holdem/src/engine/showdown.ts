import { compareHands, describeHand, evaluateSeven } from './handEval'
import { buildSidePots } from './pot'
import { clonePlayers } from './players'
import type { GameState, Player, WinnerInfo } from './types'

function bestScore(player: Player, board: GameState['communityCards']) {
  if (!player.holeCards || player.holeCards.length !== 2) {
    throw new Error(`Player ${player.id} missing hole cards at showdown`)
  }
  if (board.length !== 5) {
    throw new Error(`Board must have 5 cards at showdown, got ${board.length}`)
  }
  return evaluateSeven([...player.holeCards, ...board])
}

function oddChipOrder(
  buttonIndex: number,
  seatCount: number,
  candidateIds: string[],
  players: Player[],
): string[] {
  const ordered: string[] = []
  for (let step = 1; step <= seatCount; step += 1) {
    const idx = (buttonIndex + step) % seatCount
    const id = players[idx]!.id
    if (candidateIds.includes(id)) ordered.push(id)
  }
  return ordered
}

function computeWinners(state: GameState, players: Player[]): WinnerInfo[] {
  const pots = buildSidePots(players)
  const winners: WinnerInfo[] = []
  pots.forEach((pot, potIndex) => {
    if (pot.amount <= 0) return
    if (pot.eligiblePlayerIds.length === 0) {
      throw new Error(`Pot ${potIndex} has no eligible players`)
    }
    if (pot.eligiblePlayerIds.length === 1) {
      winners.push({ playerId: pot.eligiblePlayerIds[0]!, potIndex, amount: pot.amount })
      return
    }
    const scored = pot.eligiblePlayerIds.map((id) => {
      const player = players.find((p) => p.id === id)!
      const score = bestScore(player, state.communityCards)
      return { id, score, name: describeHand(score) }
    })
    let best = scored[0]!
    for (const s of scored) {
      if (compareHands(s.score, best.score) > 0) best = s
    }
    const top = scored.filter((s) => compareHands(s.score, best.score) === 0)
    const share = Math.floor(pot.amount / top.length)
    let remainder = pot.amount - share * top.length
    const order = oddChipOrder(
      state.buttonIndex,
      players.length,
      top.map((t) => t.id),
      players,
    )
    const amountById = new Map<string, number>()
    for (const t of top) amountById.set(t.id, share)
    for (const id of order) {
      if (remainder <= 0) break
      amountById.set(id, (amountById.get(id) ?? 0) + 1)
      remainder -= 1
    }
    for (const t of top) {
      winners.push({
        playerId: t.id,
        potIndex,
        amount: amountById.get(t.id) ?? 0,
        handName: t.name,
      })
    }
  })
  return winners
}

export function resolveShowdown(state: GameState): GameState {
  const players = clonePlayers(state.players)
  const pots = buildSidePots(players)
  const winners = computeWinners(state, players)
  const gain = new Map<string, number>()
  for (const w of winners) {
    gain.set(w.playerId, (gain.get(w.playerId) ?? 0) + w.amount)
  }
  const nextPlayers = players.map((p) => ({
    ...p,
    stack: p.stack + (gain.get(p.id) ?? 0),
    betThisStreet: 0,
  }))
  return {
    ...state,
    players: nextPlayers,
    pots,
    winners,
    street: 'handOver',
    currentActorIndex: null,
  }
}

export function awardUncontested(state: GameState): GameState {
  const players = clonePlayers(state.players)
  const contenders = players.filter((p) => p.status !== 'folded' && p.status !== 'sittingOut')
  if (contenders.length !== 1) {
    throw new Error('awardUncontested requires exactly one contender')
  }
  const winner = contenders[0]!
  const potAmount = players.reduce((sum, p) => sum + p.totalBetThisHand, 0)
  const winners: WinnerInfo[] = [{ playerId: winner.id, potIndex: 0, amount: potAmount }]
  const nextPlayers = players.map((p) => ({
    ...p,
    stack: p.id === winner.id ? p.stack + potAmount : p.stack,
    betThisStreet: 0,
  }))
  return {
    ...state,
    players: nextPlayers,
    pots: potAmount > 0 ? [{ amount: potAmount, eligiblePlayerIds: [winner.id] }] : [],
    winners,
    street: 'handOver',
    currentActorIndex: null,
  }
}
