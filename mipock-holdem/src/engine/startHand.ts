import { createDeck, draw, shuffle } from './deck'
import { clonePlayers, nextIndex } from './players'
import type { GameState, Player, Rng } from './types'

function resetPlayerForHand(player: Player): Player {
  const status = player.stack > 0 ? 'active' : 'sittingOut'
  return {
    ...player,
    holeCards: null,
    betThisStreet: 0,
    totalBetThisHand: 0,
    status,
    hasActedThisRound: false,
    mayRaise: true,
  }
}

function postBlind(player: Player, amount: number): Player {
  const pay = Math.min(player.stack, amount)
  const stack = player.stack - pay
  return {
    ...player,
    stack,
    betThisStreet: pay,
    totalBetThisHand: pay,
    status: stack === 0 ? 'allIn' : player.status,
    hasActedThisRound: false,
    mayRaise: true,
  }
}

export function startHand(state: GameState, rng: Rng): GameState {
  const activeSeats = state.players.filter((p) => p.stack > 0)
  if (activeSeats.length < 2) {
    throw new Error('Need at least 2 players with chips to start a hand')
  }

  const handId = state.handId + 1
  const buttonIndex =
    handId === 1 ? state.buttonIndex : nextIndex(state.buttonIndex, state.players.length)

  let players = clonePlayers(state.players).map(resetPlayerForHand)
  let deck = shuffle(createDeck(), rng)

  // deal hole cards
  for (let round = 0; round < 2; round += 1) {
    for (let i = 0; i < players.length; i += 1) {
      const seat = (buttonIndex + 1 + i) % players.length
      const player = players[seat]!
      if (player.status === 'sittingOut') continue
      const drawn = draw(deck, 1)
      deck = drawn.rest
      const hole = player.holeCards ? [...player.holeCards, ...drawn.cards] : drawn.cards
      players[seat] = { ...player, holeCards: hole }
    }
  }

  const n = players.length
  // find SB/BB among non-sittingOut
  let sbIndex = nextIndex(buttonIndex, n)
  while (players[sbIndex]!.status === 'sittingOut') sbIndex = nextIndex(sbIndex, n)
  let bbIndex = nextIndex(sbIndex, n)
  while (players[bbIndex]!.status === 'sittingOut') bbIndex = nextIndex(bbIndex, n)

  players[sbIndex] = postBlind(players[sbIndex]!, state.sb)
  players[bbIndex] = postBlind(players[bbIndex]!, state.bb)

  const currentBet = Math.max(...players.map((p) => p.betThisStreet))
  const lastFullRaiseSize = state.bb
  const minRaiseTo = currentBet + state.bb

  // UTG = left of BB
  let utg = nextIndex(bbIndex, n)
  while (!canStartActor(players[utg]!)) {
    utg = nextIndex(utg, n)
    if (utg === bbIndex) break
  }

  return {
    ...state,
    handId,
    street: 'preflop',
    buttonIndex,
    players,
    communityCards: [],
    deck,
    pots: [],
    currentActorIndex: canStartActor(players[utg]!) ? utg : null,
    currentBet,
    minRaiseTo,
    lastFullRaiseSize,
    lastAggressorIndex: bbIndex,
    winners: null,
    actionLog: [],
  }
}

function canStartActor(player: Player): boolean {
  return player.status === 'active' && player.stack > 0
}
