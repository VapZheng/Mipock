import { Button } from './Button'

export function RaiseControls({
  minTo,
  maxTo,
  value,
  onChange,
  potTotal,
  currentBet,
}: {
  minTo: number
  maxTo: number
  value: number
  onChange: (v: number) => void
  potTotal: number
  currentBet: number
}) {
  const clamp = (v: number) => Math.max(minTo, Math.min(maxTo, v))
  return (
    <div className="raise-controls">
      <span>加注至 {value}</span>
      <input
        type="range"
        min={minTo}
        max={maxTo}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
      <Button type="button" onClick={() => onChange(clamp(Math.floor(potTotal * 0.5) + currentBet))}>
        1/2
      </Button>
      <Button type="button" onClick={() => onChange(clamp(potTotal + currentBet))}>
        锅
      </Button>
      <Button type="button" onClick={() => onChange(maxTo)}>
        最大
      </Button>
    </div>
  )
}
