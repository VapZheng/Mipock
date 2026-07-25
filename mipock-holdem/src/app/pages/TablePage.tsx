import type { GameSession } from '../useGameSession'
import { ActionBar } from '../components/ActionBar'
import { ActionLog } from '../components/ActionLog'
import { Button } from '../components/Button'
import { FeltTable } from '../components/FeltTable'
import { Modal } from '../components/Modal'
import { Panel } from '../components/Panel'

export function TablePage({ session }: { session: GameSession }) {
  const { view, phase, dispatch, nextHand, leaveTable } = session
  if (!view) {
    return (
      <Panel>
        <p>牌桌未开始</p>
        <Button onClick={leaveTable}>回大厅</Button>
      </Panel>
    )
  }

  const humanToAct = view.seats.some((s) => s.isHuman && s.isActor)

  return (
    <div className="table-page">
      <div className="table-top">
        <div>
          盲注 <strong>{view.sb}/{view.bb}</strong>
        </div>
        <div>
          底池 <strong>{view.potTotal}</strong>
        </div>
        <div>
          Hand <strong>#{view.handId}</strong>
        </div>
        <Button onClick={leaveTable}>回大厅</Button>
      </div>
      <div className="table-stage">
        <ActionLog entries={view.actionLog} />
        <FeltTable view={view} />
        <Panel>
          <div className="side-title">本街</div>
          <div style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
            <div>阶段：{view.street}</div>
            <div>需跟注：{view.callAmount}</div>
            <div>最小加注至：{view.minRaiseTo}</div>
          </div>
        </Panel>
      </div>
      <ActionBar view={view} disabled={!humanToAct || phase === 'handOver'} onAction={dispatch} />
      {phase === 'handOver' && (
        <Modal
          title={`第 ${view.handId} 手结束`}
          actions={
            <>
              <Button onClick={leaveTable}>回大厅</Button>
              <Button variant="primary" onClick={nextHand}>
                下一手
              </Button>
            </>
          }
        >
          <div style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
            {(view.winners ?? []).map((w, i) => (
              <div key={i}>
                {w.playerId} 赢得池{w.potIndex + 1}：{w.amount}
                {w.handName ? `（${w.handName}）` : ''}
              </div>
            ))}
            {(!view.winners || view.winners.length === 0) && <div>无赢家记录</div>}
          </div>
        </Modal>
      )}
    </div>
  )
}
