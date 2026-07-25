import type { RANKS, SUITS } from './constants'

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown' | 'handOver'
export type Suit = (typeof SUITS)[number]
export type Rank = (typeof RANKS)[number]
export type Card = { rank: Rank; suit: Suit }
export type PlayerStatus = 'active' | 'folded' | 'allIn' | 'sittingOut'

export type Player = {
  id: string
  name: string
  isHuman: boolean
  stack: number
  holeCards: Card[] | null
  betThisStreet: number
  totalBetThisHand: number
  status: PlayerStatus
  hasActedThisRound: boolean
  mayRaise: boolean
}

export type Pot = {
  amount: number
  eligiblePlayerIds: string[]
}

export type PlayerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; to: number }
  | { type: 'allIn' }

export type LegalAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call'; amount: number }
  | { type: 'raise'; minTo: number; maxTo: number }
  | { type: 'allIn'; amount: number }

export type ActionLogEntry = {
  handId: number
  street: Street
  playerId: string
  playerName: string
  action: PlayerAction
  amount?: number
}

export type WinnerInfo = {
  playerId: string
  potIndex: number
  amount: number
  handName?: string
}

export type GameState = {
  handId: number
  street: Street
  buttonIndex: number
  sb: number
  bb: number
  players: Player[]
  communityCards: Card[]
  deck: Card[]
  pots: Pot[]
  currentActorIndex: number | null
  currentBet: number
  minRaiseTo: number
  lastFullRaiseSize: number
  lastAggressorIndex: number | null
  winners: WinnerInfo[] | null
  actionLog: ActionLogEntry[]
}

export type TableConfig = {
  seatCount: number
  sb: number
  bb: number
  startingStack: number
  humanName?: string
}

export type AiStyle = 'tight' | 'loose' | 'mixed'
export type PersonaId = 'tight' | 'loose' | 'maniac'

export type Rng = {
  next: () => number
}

export type HandScore = {
  category: number
  ranks: number[]
  name: string
}

export type GameView = {
  handId: number
  street: Street
  sb: number
  bb: number
  potTotal: number
  pots: Pot[]
  communityCards: Array<Card | null>
  seats: Array<{
    id: string
    name: string
    isHuman: boolean
    stack: number
    betThisStreet: number
    status: PlayerStatus
    isActor: boolean
    isButton: boolean
    displayCards: Array<Card | 'back' | null>
  }>
  legalActions: LegalAction[]
  callAmount: number
  minRaiseTo: number
  maxRaiseTo: number
  actionLog: ActionLogEntry[]
  winners: WinnerInfo[] | null
  isHandOver: boolean
}
