import { useCallback, useEffect, useRef, useState } from 'react'
import { decide } from '../ai/decide'
import { personasForStyle, type Persona } from '../ai/personas'
import {
  AI_THINK_MAX_MS,
  AI_THINK_MIN_MS,
} from '../engine/constants'
import {
  applyAction,
  continueAfterAction,
  createMathRng,
  createTable,
  isHandOver,
  projectView,
  startHand,
  type AiStyle,
  type GameState,
  type GameView,
  type PlayerAction,
  type TableConfig,
} from '../engine'
import { defaultMeta, loadMeta, saveMeta, type PersistedMeta } from './persistence'

export type SessionPhase = 'idle' | 'playing' | 'handOver'

export type GameSession = {
  view: GameView | null
  phase: SessionPhase
  meta: PersistedMeta
  error: string | null
  startTable: (config: TableConfig, aiStyle: AiStyle) => void
  dispatch: (action: PlayerAction) => void
  nextHand: () => void
  leaveTable: () => void
  clearError: () => void
}

function thinkDelayMs(rng = Math.random): number {
  return AI_THINK_MIN_MS + Math.floor(rng() * (AI_THINK_MAX_MS - AI_THINK_MIN_MS + 1))
}

export function useGameSession(): GameSession {
  const [state, setState] = useState<GameState | null>(null)
  const [meta, setMeta] = useState<PersistedMeta>(() => defaultMeta())
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    try {
      setMeta(loadMeta())
    } catch (e) {
      setError(e instanceof Error ? e.message : '存档损坏，已使用默认设置')
      const fresh = defaultMeta()
      setMeta(fresh)
      saveMeta(fresh)
    }
  }, [])
  const personasRef = useRef<Map<string, Persona>>(new Map())
  const timerRef = useRef<number | null>(null)
  const stateRef = useRef<GameState | null>(null)
  const rngRef = useRef(createMathRng())

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => () => clearTimer(), [clearTimer])

  const humanId = 'p0'

  const commitState = useCallback(
    (next: GameState, updateStats: boolean) => {
      setState(next)
      if (updateStats && isHandOver(next) && next.winners) {
        setMeta((prev) => {
          const humanWon = next.winners!.some((w) => w.playerId === humanId && w.amount > 0)
          const updated: PersistedMeta = {
            ...prev,
            stats: {
              handsPlayed: prev.stats.handsPlayed + 1,
              handsWon: prev.stats.handsWon + (humanWon ? 1 : 0),
            },
          }
          saveMeta(updated)
          return updated
        })
      }
    },
    [],
  )

  const runAiLoop = useCallback(() => {
    clearTimer()
    const schedule = () => {
      const current = stateRef.current
      if (!current || isHandOver(current)) return
      if (current.currentActorIndex === null) {
        const advanced = continueAfterAction(current, rngRef.current)
        commitState(advanced, isHandOver(advanced))
        stateRef.current = advanced
        if (!isHandOver(advanced)) schedule()
        return
      }
      const actor = current.players[current.currentActorIndex]!
      if (actor.isHuman) return
      timerRef.current = window.setTimeout(() => {
        try {
          const snap = stateRef.current
          if (!snap || snap.currentActorIndex === null) return
          const p = snap.players[snap.currentActorIndex]!
          if (p.isHuman) return
          const persona = personasRef.current.get(p.id)
          if (!persona) throw new Error(`Missing persona for ${p.id}`)
          const action = decide(snap, p.id, persona, rngRef.current)
          let next = applyAction(snap, p.id, action)
          next = continueAfterAction(next, rngRef.current)
          commitState(next, isHandOver(next))
          stateRef.current = next
          if (!isHandOver(next)) schedule()
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e))
        }
      }, thinkDelayMs())
    }
    schedule()
  }, [clearTimer, commitState])

  useEffect(() => {
    if (!state) return
    if (isHandOver(state)) return
    if (state.currentActorIndex === null) {
      runAiLoop()
      return
    }
    const actor = state.players[state.currentActorIndex]
    if (actor && !actor.isHuman) runAiLoop()
  }, [state, runAiLoop])

  const startTable = useCallback(
    (config: TableConfig, aiStyle: AiStyle) => {
      clearTimer()
      try {
        let table = createTable(config)
        const personas = personasForStyle(aiStyle, config.seatCount - 1)
        const map = new Map<string, Persona>()
        table.players.forEach((p, i) => {
          if (!p.isHuman) map.set(p.id, personas[i - 1] ?? personas[0]!)
        })
        personasRef.current = map
        table = startHand(table, rngRef.current)
        setError(null)
        setMeta((prev) => {
          const updated: PersistedMeta = {
            ...prev,
            settings: {
              seatCount: config.seatCount,
              sb: config.sb,
              bb: config.bb,
              startingStack: config.startingStack,
              aiStyle,
            },
          }
          saveMeta(updated)
          return updated
        })
        commitState(table, false)
        stateRef.current = table
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      }
    },
    [clearTimer, commitState],
  )

  const dispatch = useCallback(
    (action: PlayerAction) => {
      const current = stateRef.current
      if (!current) return
      if (isHandOver(current)) return
      if (current.currentActorIndex === null) return
      const actor = current.players[current.currentActorIndex]!
      if (!actor.isHuman) return
      try {
        let next = applyAction(current, actor.id, action)
        next = continueAfterAction(next, rngRef.current)
        commitState(next, isHandOver(next))
        stateRef.current = next
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      }
    },
    [commitState],
  )

  const nextHand = useCallback(() => {
    const current = stateRef.current
    if (!current) return
    clearTimer()
    try {
      const next = startHand(current, rngRef.current)
      commitState(next, false)
      stateRef.current = next
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [clearTimer, commitState])

  const leaveTable = useCallback(() => {
    clearTimer()
    setState(null)
    stateRef.current = null
  }, [clearTimer])

  const phase: SessionPhase = !state ? 'idle' : isHandOver(state) ? 'handOver' : 'playing'
  const view = state ? projectView(state, humanId) : null

  return {
    view,
    phase,
    meta,
    error,
    startTable,
    dispatch,
    nextHand,
    leaveTable,
    clearError: () => setError(null),
  }
}
