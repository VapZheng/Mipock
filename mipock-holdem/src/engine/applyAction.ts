import { assertActionLegal, remainingToCall } from './legalActions'
import { clonePlayers, findNextActor } from './players'
import type { GameState, Player, PlayerAction } from './types'

function withLog(
  state: GameState,
  player: Player,
  action: PlayerAction,
  amount: number | undefined,
  players: Player[],
  extras: Partial<GameState>,
): GameState {
  return {
    ...state,
    players,
    actionLog: [
      ...state.actionLog,
      {
        handId: state.handId,
        street: state.street,
        playerId: player.id,
        playerName: player.name,
        action,
        amount,
      },
    ],
    ...extras,
  }
}

function applyCommit(player: Player, toStreetTotal: number): Player {
  if (toStreetTotal < player.betThisStreet) {
    throw new Error('Cannot decrease street bet')
  }
  const add = toStreetTotal - player.betThisStreet
  if (add > player.stack) throw new Error('Commit exceeds stack')
  const stack = player.stack - add
  return {
    ...player,
    stack,
    betThisStreet: toStreetTotal,
    totalBetThisHand: player.totalBetThisHand + add,
    status: stack === 0 ? 'allIn' : player.status,
  }
}

export function applyAction(
  state: GameState,
  playerId: string,
  action: PlayerAction,
): GameState {
  assertActionLegal(state, playerId, action)
  const actorIndex = state.currentActorIndex
  if (actorIndex === null) throw new Error('No current actor')
  const players = clonePlayers(state.players)
  const player = players[actorIndex]!
  if (player.id !== playerId) throw new Error('Actor mismatch')

  if (action.type === 'fold') {
    players[actorIndex] = {
      ...player,
      status: 'folded',
      hasActedThisRound: true,
      mayRaise: false,
    }
    const next = findNextActor({ ...state, players }, actorIndex)
    return withLog(state, player, action, undefined, players, {
      currentActorIndex: next,
    })
  }

  if (action.type === 'check') {
    players[actorIndex] = { ...player, hasActedThisRound: true }
    const next = findNextActor({ ...state, players }, actorIndex)
    return withLog(state, player, action, undefined, players, {
      currentActorIndex: next,
    })
  }

  if (action.type === 'call') {
    const toCall = remainingToCall(player, state.currentBet)
    const pay = Math.min(toCall, player.stack)
    const updated = applyCommit(player, player.betThisStreet + pay)
    players[actorIndex] = { ...updated, hasActedThisRound: true }
    const next = findNextActor({ ...state, players }, actorIndex)
    return withLog(state, player, action, pay, players, {
      currentActorIndex: next,
    })
  }

  if (action.type === 'allIn') {
    return applyRaiseLike(
      state,
      players,
      actorIndex,
      player,
      player.betThisStreet + player.stack,
      { type: 'allIn' },
    )
  }

  return applyRaiseLike(state, players, actorIndex, player, action.to, action)
}

function applyRaiseLike(
  state: GameState,
  players: Player[],
  actorIndex: number,
  player: Player,
  to: number,
  action: PlayerAction,
): GameState {
  if (to <= player.betThisStreet) {
    throw new Error('Raise/all-in must increase street total')
  }
  const updated = applyCommit(player, to)
  const raiseSize = to - state.currentBet
  const isFullRaise = to >= state.minRaiseTo && raiseSize >= state.lastFullRaiseSize
  const isIncrease = to > state.currentBet

  players[actorIndex] = {
    ...updated,
    hasActedThisRound: true,
    mayRaise: true,
  }

  let currentBet = state.currentBet
  let minRaiseTo = state.minRaiseTo
  let lastFullRaiseSize = state.lastFullRaiseSize
  let lastAggressorIndex = state.lastAggressorIndex

  if (isIncrease) {
    currentBet = to
    lastAggressorIndex = actorIndex
    if (isFullRaise) {
      lastFullRaiseSize = raiseSize
      minRaiseTo = currentBet + lastFullRaiseSize
      for (let i = 0; i < players.length; i += 1) {
        if (i === actorIndex) continue
        const p = players[i]!
        if (p.status === 'active') {
          players[i] = { ...p, hasActedThisRound: false, mayRaise: true }
        }
      }
    } else {
      for (let i = 0; i < players.length; i += 1) {
        if (i === actorIndex) continue
        const p = players[i]!
        if (p.status !== 'active') continue
        if (p.betThisStreet < currentBet) {
          players[i] = { ...p, hasActedThisRound: false, mayRaise: false }
        }
      }
    }
  }

  const nextState: GameState = {
    ...state,
    players,
    currentBet,
    minRaiseTo,
    lastFullRaiseSize,
    lastAggressorIndex,
  }
  const next = findNextActor(nextState, actorIndex)
  return withLog(state, player, action, to, players, {
    currentActorIndex: next,
    currentBet,
    minRaiseTo,
    lastFullRaiseSize,
    lastAggressorIndex,
  })
}
