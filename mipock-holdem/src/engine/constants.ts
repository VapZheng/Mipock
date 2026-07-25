export const MIN_SEATS = 3
export const MAX_SEATS = 6
export const DEFAULT_SB = 5
export const DEFAULT_BB = 10
export const DEFAULT_STARTING_STACK = 1000
export const MIN_STACK_BB_MULTIPLIER = 40
export const AI_THINK_MIN_MS = 400
export const AI_THINK_MAX_MS = 900
export const DEAL_STAGGER_MS = 120
export const STORAGE_KEY = 'mipock_meta_v1'
export const META_VERSION = 1 as const
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const
export const SUITS = ['s', 'h', 'd', 'c'] as const
export const HAND_CATEGORY = {
  HIGH_CARD: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  QUADS: 7,
  STRAIGHT_FLUSH: 8,
  ROYAL_FLUSH: 9,
} as const
