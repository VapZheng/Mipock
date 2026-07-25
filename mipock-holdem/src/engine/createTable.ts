import { assertTableConfig } from './validateConfig'
import type { GameState, Player, TableConfig } from './types'

function makePlayer(id: string, name: string, isHuman: boolean, stack: number): Player {
  return {
    id,
    name,
    isHuman,
    stack,
    holeCards: null,
    betThisStreet: 0,
    totalBetThisHand: 0,
    status: stack > 0 ? 'active' : 'sittingOut',
    hasActedThisRound: false,
    mayRaise: true,
  }
}

export function createTable(config: TableConfig): GameState {
  assertTableConfig(config)
  const humanName = config.humanName ?? '你'
  const players: Player[] = []
  for (let i = 0; i < config.seatCount; i += 1) {
    if (i === 0) {
      players.push(makePlayer('p0', humanName, true, config.startingStack))
    } else {
      players.push(makePlayer(`p${i}`, `AI-${i}`, false, config.startingStack))
    }
  }
  return {
    handId: 0,
    street: 'handOver',
    buttonIndex: 0,
    sb: config.sb,
    bb: config.bb,
    players,
    communityCards: [],
    deck: [],
    pots: [],
    currentActorIndex: null,
    currentBet: 0,
    minRaiseTo: config.bb,
    lastFullRaiseSize: config.bb,
    lastAggressorIndex: null,
    winners: null,
    actionLog: [],
  }
}
