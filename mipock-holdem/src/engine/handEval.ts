import { HAND_CATEGORY } from './constants'
import type { Card, HandScore, Rank } from './types'

const RANK_TO_VALUE: Record<Rank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
}

const CATEGORY_NAME: Record<number, string> = {
  [HAND_CATEGORY.HIGH_CARD]: '高牌',
  [HAND_CATEGORY.PAIR]: '一对',
  [HAND_CATEGORY.TWO_PAIR]: '两对',
  [HAND_CATEGORY.TRIPS]: '三条',
  [HAND_CATEGORY.STRAIGHT]: '顺子',
  [HAND_CATEGORY.FLUSH]: '同花',
  [HAND_CATEGORY.FULL_HOUSE]: '葫芦',
  [HAND_CATEGORY.QUADS]: '四条',
  [HAND_CATEGORY.STRAIGHT_FLUSH]: '同花顺',
  [HAND_CATEGORY.ROYAL_FLUSH]: '皇家同花顺',
}

export function rankValue(rank: Rank): number {
  return RANK_TO_VALUE[rank]
}

function scoreOf(category: number, ranks: number[]): HandScore {
  return { category, ranks, name: CATEGORY_NAME[category] ?? '未知' }
}

function compareRankLists(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function compareHands(a: HandScore, b: HandScore): number {
  if (a.category !== b.category) return a.category - b.category
  return compareRankLists(a.ranks, b.ranks)
}

export function describeHand(score: HandScore): string {
  return score.name
}

function findStraightHigh(valueSet: Set<number>): number | null {
  // Check A-high down to 5-high (wheel)
  for (let high = 14; high >= 5; high -= 1) {
    let ok = true
    for (let offset = 0; offset < 5; offset += 1) {
      const need = high - offset
      if (need === 1) {
        if (!valueSet.has(14)) {
          ok = false
          break
        }
      } else if (!valueSet.has(need)) {
        ok = false
        break
      }
    }
    if (ok) return high
  }
  return null
}

function countByRank(cards: Card[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const card of cards) {
    const v = rankValue(card.rank)
    map.set(v, (map.get(v) ?? 0) + 1)
  }
  return map
}

export function evaluateFive(cards: Card[]): HandScore {
  if (cards.length !== 5) {
    throw new Error(`evaluateFive expects 5 cards, got ${cards.length}`)
  }
  const counts = countByRank(cards)
  const valuesDesc = [...counts.keys()].sort((a, b) => b - a)
  const valueSet = new Set(valuesDesc)
  const isFlush = cards.every((c) => c.suit === cards[0]!.suit)
  const straightHigh = findStraightHigh(valueSet)

  const groups = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1]
    return b[0] - a[0]
  })

  if (isFlush && straightHigh !== null) {
    if (straightHigh === 14) return scoreOf(HAND_CATEGORY.ROYAL_FLUSH, [14])
    return scoreOf(HAND_CATEGORY.STRAIGHT_FLUSH, [straightHigh])
  }
  if (groups[0]?.[1] === 4) {
    const quad = groups[0][0]
    const kicker = groups.find((g) => g[0] !== quad)?.[0] ?? 0
    return scoreOf(HAND_CATEGORY.QUADS, [quad, kicker])
  }
  if (groups[0]?.[1] === 3 && groups[1]?.[1] === 2) {
    return scoreOf(HAND_CATEGORY.FULL_HOUSE, [groups[0][0], groups[1][0]])
  }
  if (isFlush) {
    return scoreOf(HAND_CATEGORY.FLUSH, valuesDesc)
  }
  if (straightHigh !== null) {
    return scoreOf(HAND_CATEGORY.STRAIGHT, [straightHigh])
  }
  if (groups[0]?.[1] === 3) {
    const trip = groups[0][0]
    const kickers = groups.filter((g) => g[0] !== trip).map((g) => g[0])
    return scoreOf(HAND_CATEGORY.TRIPS, [trip, ...kickers])
  }
  if (groups[0]?.[1] === 2 && groups[1]?.[1] === 2) {
    const highPair = Math.max(groups[0][0], groups[1][0])
    const lowPair = Math.min(groups[0][0], groups[1][0])
    const kicker = groups.find((g) => g[1] === 1)?.[0] ?? 0
    return scoreOf(HAND_CATEGORY.TWO_PAIR, [highPair, lowPair, kicker])
  }
  if (groups[0]?.[1] === 2) {
    const pair = groups[0][0]
    const kickers = groups.filter((g) => g[0] !== pair).map((g) => g[0])
    return scoreOf(HAND_CATEGORY.PAIR, [pair, ...kickers])
  }
  return scoreOf(HAND_CATEGORY.HIGH_CARD, valuesDesc)
}

function combinationsFive(cards: Card[]): Card[][] {
  const result: Card[][] = []
  const n = cards.length
  for (let a = 0; a < n - 4; a += 1) {
    for (let b = a + 1; b < n - 3; b += 1) {
      for (let c = b + 1; c < n - 2; c += 1) {
        for (let d = c + 1; d < n - 1; d += 1) {
          for (let e = d + 1; e < n; e += 1) {
            result.push([cards[a]!, cards[b]!, cards[c]!, cards[d]!, cards[e]!])
          }
        }
      }
    }
  }
  return result
}

export function evaluateSeven(cards: Card[]): HandScore {
  if (cards.length !== 7) {
    throw new Error(`evaluateSeven expects 7 cards, got ${cards.length}`)
  }
  let best: HandScore | null = null
  for (const five of combinationsFive(cards)) {
    const score = evaluateFive(five)
    if (!best || compareHands(score, best) > 0) best = score
  }
  if (!best) throw new Error('No hand score computed')
  return best
}
