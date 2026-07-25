import { getLegalActions } from './legalActions'
import { buildSidePots, potTotal } from './pot'
import type { Card, GameState, GameView } from './types'

export function projectView(state: GameState, humanId: string): GameView {
  const showdown = state.street === 'showdown' || state.street === 'handOver'
  const pots = state.pots.length > 0 ? state.pots : buildSidePots(state.players)
  const communityCards: Array<Card | null> = [...state.communityCards]
  while (communityCards.length < 5) communityCards.push(null)

  const human = state.players.find((p) => p.id === humanId)
  const legalActions =
    human && state.currentActorIndex !== null && state.players[state.currentActorIndex]?.id === humanId
      ? getLegalActions(state, humanId)
      : []

  const callAmount =
    human && state.currentBet > human.betThisStreet
      ? Math.min(human.stack, state.currentBet - human.betThisStreet)
      : 0

  const maxRaiseTo = human ? human.betThisStreet + human.stack : 0

  return {
    handId: state.handId,
    street: state.street,
    sb: state.sb,
    bb: state.bb,
    potTotal: potTotal(pots) || state.players.reduce((s, p) => s + p.totalBetThisHand, 0),
    pots,
    communityCards,
    seats: state.players.map((p, index) => {
      let displayCards: Array<Card | 'back' | null> = [null, null]
      if (p.holeCards) {
        if (p.isHuman || p.id === humanId || (showdown && p.status !== 'folded')) {
          displayCards = p.holeCards
        } else if (p.status !== 'folded') {
          displayCards = ['back', 'back']
        }
      }
      return {
        id: p.id,
        name: p.name,
        isHuman: p.isHuman,
        stack: p.stack,
        betThisStreet: p.betThisStreet,
        status: p.status,
        isActor: state.currentActorIndex === index,
        isButton: state.buttonIndex === index,
        displayCards,
      }
    }),
    legalActions,
    callAmount,
    minRaiseTo: state.minRaiseTo,
    maxRaiseTo,
    actionLog: state.actionLog,
    winners: state.winners,
    isHandOver: state.street === 'handOver',
  }
}
