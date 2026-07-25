import { MAX_SEATS, MIN_SEATS, MIN_STACK_BB_MULTIPLIER } from './constants'
import type { TableConfig } from './types'

export function assertTableConfig(config: TableConfig): void {
  if (
    !Number.isInteger(config.seatCount) ||
    config.seatCount < MIN_SEATS ||
    config.seatCount > MAX_SEATS
  ) {
    throw new Error(`seatCount must be integer ${MIN_SEATS}..${MAX_SEATS}`)
  }
  if (!Number.isInteger(config.sb) || config.sb < 1) {
    throw new Error('sb must be integer >= 1')
  }
  if (!Number.isInteger(config.bb) || config.bb < config.sb) {
    throw new Error('bb must be integer >= sb')
  }
  const minStack = config.bb * MIN_STACK_BB_MULTIPLIER
  if (!Number.isInteger(config.startingStack) || config.startingStack < minStack) {
    throw new Error(`startingStack must be >= ${MIN_STACK_BB_MULTIPLIER} * bb`)
  }
}
