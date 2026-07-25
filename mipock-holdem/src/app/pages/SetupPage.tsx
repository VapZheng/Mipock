import type { AiStyle, TableConfig } from '../../engine/types'
import type { PersistedMeta } from '../persistence'
import { Panel } from '../components/Panel'
import { SetupForm } from '../components/SetupForm'

export function SetupPage({
  meta,
  onBack,
  onStart,
}: {
  meta: PersistedMeta
  onBack: () => void
  onStart: (config: TableConfig, style: AiStyle) => void
}) {
  return (
    <div className="setup-layout">
      <Panel>
        <div className="side-title">开局设置</div>
        <SetupForm
          initial={meta.settings}
          initialStyle={meta.settings.aiStyle}
          onBack={onBack}
          onSubmit={onStart}
        />
      </Panel>
      <Panel>
        <div className="side-title">说明</div>
        <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
          每次从这里开始时，全员筹码重置为起始筹码。同桌连续「下一手」会保留筹码变化。不做跨会话带码。
        </p>
      </Panel>
    </div>
  )
}
