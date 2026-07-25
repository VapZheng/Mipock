import { useState } from 'react'
import {
  DEFAULT_BB,
  DEFAULT_SB,
  DEFAULT_STARTING_STACK,
  MAX_SEATS,
  MIN_SEATS,
  MIN_STACK_BB_MULTIPLIER,
} from '../../engine/constants'
import { assertTableConfig } from '../../engine'
import type { AiStyle, TableConfig } from '../../engine/types'
import { Button } from './Button'

export function SetupForm({
  initial,
  initialStyle,
  onSubmit,
  onBack,
}: {
  initial?: Partial<TableConfig>
  initialStyle?: AiStyle
  onSubmit: (config: TableConfig, style: AiStyle) => void
  onBack: () => void
}) {
  const [seatCount, setSeatCount] = useState(initial?.seatCount ?? MIN_SEATS)
  const [sb, setSb] = useState(initial?.sb ?? DEFAULT_SB)
  const [bb, setBb] = useState(initial?.bb ?? DEFAULT_BB)
  const [startingStack, setStartingStack] = useState(
    initial?.startingStack ?? DEFAULT_STARTING_STACK,
  )
  const [aiStyle, setAiStyle] = useState<AiStyle>(initialStyle ?? 'mixed')
  const [error, setError] = useState<string | null>(null)

  const applyPreset = (s: number, b: number) => {
    setSb(s)
    setBb(b)
  }

  const submit = () => {
    const config: TableConfig = { seatCount, sb, bb, startingStack }
    try {
      assertTableConfig(config)
      setError(null)
      onSubmit(config, aiStyle)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="setup-form">
      <label>
        座位数（{MIN_SEATS}–{MAX_SEATS}）
        <select value={seatCount} onChange={(e) => setSeatCount(Number(e.target.value))}>
          {Array.from({ length: MAX_SEATS - MIN_SEATS + 1 }, (_, i) => MIN_SEATS + i).map((n) => (
            <option key={n} value={n}>
              {n} 人
            </option>
          ))}
        </select>
      </label>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button type="button" onClick={() => applyPreset(5, 10)}>
          5/10
        </Button>
        <Button type="button" onClick={() => applyPreset(10, 20)}>
          10/20
        </Button>
      </div>
      <label>
        小盲
        <input type="number" value={sb} onChange={(e) => setSb(Number(e.target.value))} />
      </label>
      <label>
        大盲
        <input type="number" value={bb} onChange={(e) => setBb(Number(e.target.value))} />
      </label>
      <label>
        起始筹码（≥ {MIN_STACK_BB_MULTIPLIER}×BB）
        <input
          type="number"
          value={startingStack}
          onChange={(e) => setStartingStack(Number(e.target.value))}
        />
      </label>
      <label>
        AI 风格
        <select value={aiStyle} onChange={(e) => setAiStyle(e.target.value as AiStyle)}>
          <option value="tight">稳健</option>
          <option value="loose">松凶</option>
          <option value="mixed">混合</option>
        </select>
      </label>
      {error && <div style={{ color: 'var(--danger)' }}>{error}</div>}
      <div style={{ display: 'flex', gap: 10 }}>
        <Button type="button" onClick={onBack}>
          返回
        </Button>
        <Button type="button" variant="primary" onClick={submit}>
          开始
        </Button>
      </div>
    </div>
  )
}
