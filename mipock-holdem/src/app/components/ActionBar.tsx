import { useEffect, useState } from 'react'
import type { GameView, PlayerAction } from '../../engine/types'
import { Button } from './Button'
import { RaiseControls } from './RaiseControls'

export function ActionBar({
  view,
  disabled,
  onAction,
}: {
  view: GameView
  disabled: boolean
  onAction: (action: PlayerAction) => void
}) {
  const raise = view.legalActions.find((a) => a.type === 'raise')
  const call = view.legalActions.find((a) => a.type === 'call')
  const canCheck = view.legalActions.some((a) => a.type === 'check')
  const canFold = view.legalActions.some((a) => a.type === 'fold')
  const canAllIn = view.legalActions.some((a) => a.type === 'allIn')
  const [raiseTo, setRaiseTo] = useState(raise?.minTo ?? view.minRaiseTo)

  useEffect(() => {
    if (raise) setRaiseTo(raise.minTo)
  }, [raise?.minTo, raise?.maxTo, view.handId, view.street])

  return (
    <div className="action-bar">
      <Button variant="danger" disabled={disabled || !canFold} onClick={() => onAction({ type: 'fold' })}>
        弃牌
      </Button>
      {canCheck ? (
        <Button disabled={disabled} onClick={() => onAction({ type: 'check' })}>
          过牌
        </Button>
      ) : (
        <Button disabled={disabled || !call} onClick={() => onAction({ type: 'call' })}>
          跟注 {call?.amount ?? view.callAmount}
        </Button>
      )}
      {raise && (
        <>
          <RaiseControls
            minTo={raise.minTo}
            maxTo={raise.maxTo}
            value={raiseTo}
            onChange={setRaiseTo}
            potTotal={view.potTotal}
            currentBet={view.seats.find((s) => s.isHuman)?.betThisStreet ?? 0}
          />
          <Button
            variant="primary"
            disabled={disabled}
            onClick={() => onAction({ type: 'raise', to: raiseTo })}
          >
            加注
          </Button>
        </>
      )}
      <Button disabled={disabled || !canAllIn} onClick={() => onAction({ type: 'allIn' })}>
        全下
      </Button>
    </div>
  )
}
