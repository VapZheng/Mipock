import type { Player, Pot } from './types'

export function buildSidePots(players: Player[]): Pot[] {
  const contributors = players
    .map((p) => ({ id: p.id, total: p.totalBetThisHand, folded: p.status === 'folded' }))
    .filter((p) => p.total > 0)

  if (contributors.length === 0) return []

  const levels = [...new Set(contributors.map((c) => c.total))].sort((a, b) => a - b)
  const pots: Pot[] = []
  let prev = 0

  for (const level of levels) {
    const layerSize = level - prev
    const inLayer = contributors.filter((c) => c.total >= level)
    const amount = layerSize * inLayer.length
    if (amount <= 0) {
      prev = level
      continue
    }
    const eligiblePlayerIds = inLayer.filter((c) => !c.folded).map((c) => c.id)
    pots.push({ amount, eligiblePlayerIds })
    prev = level
  }

  // merge consecutive pots with identical eligible sets for cleanliness? keep layered pots as-is
  return pots.filter((p) => p.amount > 0)
}

export function potTotal(pots: Pot[]): number {
  return pots.reduce((sum, pot) => sum + pot.amount, 0)
}
