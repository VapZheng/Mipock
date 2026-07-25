import {
  DEFAULT_BB,
  DEFAULT_SB,
  DEFAULT_STARTING_STACK,
  META_VERSION,
  MIN_SEATS,
  STORAGE_KEY,
} from '../engine/constants'
import type { AiStyle } from '../engine/types'

export type PersistedMeta = {
  version: typeof META_VERSION
  settings: {
    seatCount: number
    sb: number
    bb: number
    startingStack: number
    aiStyle: AiStyle
  }
  stats: {
    handsPlayed: number
    handsWon: number
  }
}

export function defaultMeta(): PersistedMeta {
  return {
    version: META_VERSION,
    settings: {
      seatCount: MIN_SEATS,
      sb: DEFAULT_SB,
      bb: DEFAULT_BB,
      startingStack: DEFAULT_STARTING_STACK,
      aiStyle: 'mixed',
    },
    stats: { handsPlayed: 0, handsWon: 0 },
  }
}

function assertMeta(meta: PersistedMeta): void {
  if (meta.version !== META_VERSION) throw new Error('Unsupported meta version')
  if (!meta.settings || !meta.stats) throw new Error('Invalid meta shape')
  if (!Number.isInteger(meta.stats.handsPlayed) || meta.stats.handsPlayed < 0) {
    throw new Error('Invalid handsPlayed')
  }
}

export function loadMeta(): PersistedMeta {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultMeta()
  const parsed = JSON.parse(raw) as PersistedMeta
  assertMeta(parsed)
  return parsed
}

export function saveMeta(meta: PersistedMeta): void {
  assertMeta(meta)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meta))
}
