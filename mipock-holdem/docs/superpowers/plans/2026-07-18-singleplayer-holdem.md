# Singleplayer Hold'em (Mipock) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build a browser single-player No-Limit Texas Hold'em game (1 human vs 2–5 AI) with a pure, testable engine and 牌宗-inspired ink/gold UI.

**Architecture:** Immutable pure `PokerEngine` owns rules; `GameController` owns timing/AI/animation locks; React UI only renders `GameView` and dispatches actions. No backend; settings/stats in `localStorage`.

**Tech Stack:** Vite + React + TypeScript, CSS variables (no Tailwind required), Vitest for engine tests.

**Spec:** `docs/superpowers/specs/2026-07-18-singleplayer-holdem-design.md` (Approved)

---

## File Map

```text
package.json
vite.config.ts
tsconfig.json
tsconfig.app.json
tsconfig.node.json
index.html
src/main.tsx
src/App.tsx
src/vite-env.d.ts
src/engine/types.ts
src/engine/constants.ts
src/engine/rng.ts
src/engine/deck.ts
src/engine/handEval.ts
src/engine/pot.ts
src/engine/legalActions.ts
src/engine/betting.ts
src/engine/createTable.ts
src/engine/startHand.ts
src/engine/applyAction.ts
src/engine/continueStreet.ts
src/engine/showdown.ts
src/engine/projectView.ts
src/engine/index.ts
src/ai/personas.ts
src/ai/decide.ts
src/app/persistence.ts
src/app/GameController.tsx
src/app/useGameSession.ts
src/app/pages/HomePage.tsx
src/app/pages/SetupPage.tsx
src/app/pages/TablePage.tsx
src/app/pages/HelpPage.tsx
src/app/components/AppShell.tsx
src/app/components/Brand.tsx
src/app/components/Panel.tsx
src/app/components/Button.tsx
src/app/components/CardView.tsx
src/app/components/Seat.tsx
src/app/components/FeltTable.tsx
src/app/components/CommunityCards.tsx
src/app/components/PotDisplay.tsx
src/app/components/ActionBar.tsx
src/app/components/RaiseControls.tsx
src/app/components/ActionLog.tsx
src/app/components/Modal.tsx
src/app/components/Toast.tsx
src/app/components/SetupForm.tsx
src/styles/tokens.css
src/styles/shell.css
src/styles/table.css
src/styles/pages.css
src/engine/__tests__/deck.test.ts
src/engine/__tests__/handEval.test.ts
src/engine/__tests__/pot.test.ts
src/engine/__tests__/betting.test.ts
src/engine/__tests__/handFlow.test.ts
src/engine/__tests__/sidePot.test.ts
src/engine/__tests__/reopen.test.ts
```

**Engineering limits (hard):** function ≤50 lines, file ≤300 lines, nesting ≤3, ≤3 positional params, complexity ≤10, no magic numbers, no silent fallbacks.

---

### Task 1: Scaffold Vite + React + TS + Vitest

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`

- [x] **Step 1: Scaffold project**

```bash
cd /Users/zhengpingdeng/Documents/个人code/Mipock
npm create vite@latest . -- --template react-ts
```

If directory not empty (has `docs/`), create in temp and move files, or manually write configs below.

- [x] **Step 2: Install deps and Vitest**

```bash
npm install
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom
```

- [x] **Step 3: Configure Vitest in `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

- [x] **Step 4: Add scripts to `package.json`**

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run --testTimeout=60000",
    "test:watch": "vitest"
  }
}
```

- [x] **Step 5: Minimal `src/App.tsx` placeholder**

```tsx
export default function App() {
  return <div id="mipock-root">Mipock</div>
}
```

- [x] **Step 6: Verify**

```bash
npm test
npm run build
```

Expected: tests exit 0 (or no tests yet ok); build succeeds.

- [x] **Step 7: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig*.json index.html src
git commit -m "chore: scaffold Vite React TS with Vitest"
```

---

### Task 2: Engine types and constants

**Files:**
- Create: `src/engine/types.ts`, `src/engine/constants.ts`, `src/engine/rng.ts`

- [x] **Step 1: Write `src/engine/constants.ts`**

```ts
export const MIN_SEATS = 3
export const MAX_SEATS = 6
export const DEFAULT_SB = 5
export const DEFAULT_BB = 10
export const DEFAULT_STARTING_STACK = 1000
export const MIN_STACK_BB_MULTIPLIER = 40
export const AI_THINK_MIN_MS = 400
export const AI_THINK_MAX_MS = 900
export const DEAL_STAGGER_MS = 120
export const STORAGE_KEY = 'mipock_meta_v1'
export const META_VERSION = 1 as const
export const RANKS = ['2','3','4','5','6','7','8','9','T','J','Q','K','A'] as const
export const SUITS = ['s','h','d','c'] as const
```

- [x] **Step 2: Write `src/engine/types.ts`**

```ts
import type { RANKS, SUITS } from './constants'

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown' | 'handOver'
export type Suit = (typeof SUITS)[number]
export type Rank = (typeof RANKS)[number]
export type Card = { rank: Rank; suit: Suit }
export type PlayerStatus = 'active' | 'folded' | 'allIn' | 'sittingOut'

export type Player = {
  id: string
  name: string
  isHuman: boolean
  stack: number
  holeCards: Card[] | null
  betThisStreet: number
  totalBetThisHand: number
  status: PlayerStatus
  hasActedThisRound: boolean
}

export type Pot = {
  amount: number
  eligiblePlayerIds: string[]
}

export type PlayerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; to: number }
  | { type: 'allIn' }

export type LegalAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call'; amount: number }
  | { type: 'raise'; minTo: number; maxTo: number }
  | { type: 'allIn'; amount: number }

export type ActionLogEntry = {
  handId: number
  street: Street
  playerId: string
  playerName: string
  action: PlayerAction
  amount?: number
}

export type WinnerInfo = {
  playerId: string
  potIndex: number
  amount: number
  handName?: string
}

export type GameState = {
  handId: number
  street: Street
  buttonIndex: number
  sb: number
  bb: number
  players: Player[]
  communityCards: Card[]
  deck: Card[]
  pots: Pot[]
  currentActorIndex: number | null
  currentBet: number
  minRaiseTo: number
  lastFullRaiseSize: number
  lastAggressorIndex: number | null
  winners: WinnerInfo[] | null
  actionLog: ActionLogEntry[]
}

export type TableConfig = {
  seatCount: number
  sb: number
  bb: number
  startingStack: number
  humanName?: string
}

export type AiStyle = 'tight' | 'loose' | 'mixed'
export type PersonaId = 'tight' | 'loose' | 'maniac'

export type Rng = {
  next: () => number // [0, 1)
}

export type GameView = {
  handId: number
  street: Street
  sb: number
  bb: number
  potTotal: number
  pots: Pot[]
  communityCards: Array<Card | null>
  seats: Array<{
    id: string
    name: string
    isHuman: boolean
    stack: number
    betThisStreet: number
    status: PlayerStatus
    isActor: boolean
    isButton: boolean
    displayCards: Array<Card | 'back' | null>
  }>
  legalActions: LegalAction[]
  callAmount: number
  minRaiseTo: number
  maxRaiseTo: number
  actionLog: ActionLogEntry[]
  winners: WinnerInfo[] | null
  isHandOver: boolean
}
```

- [x] **Step 3: Write `src/engine/rng.ts`**

```ts
import type { Rng } from './types'

export function createMathRng(): Rng {
  return { next: () => Math.random() }
}

/** Deterministic LCG for tests */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0
  return {
    next: () => {
      state = (1664525 * state + 1013904223) >>> 0
      return state / 0x100000000
    },
  }
}
```

- [x] **Step 4: Commit**

```bash
git add src/engine/types.ts src/engine/constants.ts src/engine/rng.ts
git commit -m "feat(engine): add core types, constants, and RNG"
```

---

### Task 3: Deck (TDD)

**Files:**
- Create: `src/engine/deck.ts`, `src/engine/__tests__/deck.test.ts`

- [x] **Step 1: Failing test**

```ts
// src/engine/__tests__/deck.test.ts
import { describe, expect, it } from 'vitest'
import { createDeck, shuffle } from '../deck'
import { createSeededRng } from '../rng'

describe('deck', () => {
  it('creates 52 unique cards', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(52)
    const keys = new Set(deck.map((c) => `${c.rank}${c.suit}`))
    expect(keys.size).toBe(52)
  })

  it('shuffle is deterministic with seeded rng', () => {
    const a = shuffle(createDeck(), createSeededRng(42))
    const b = shuffle(createDeck(), createSeededRng(42))
    expect(a).toEqual(b)
  })

  it('shuffle does not mutate input', () => {
    const original = createDeck()
    const copy = [...original]
    shuffle(original, createSeededRng(1))
    expect(original).toEqual(copy)
  })
})
```

- [x] **Step 2: Run fail**

```bash
npm test -- src/engine/__tests__/deck.test.ts
```

Expected: FAIL module not found / export missing.

- [x] **Step 3: Implement `src/engine/deck.ts`**

```ts
import { RANKS, SUITS } from './constants'
import type { Card, Rng } from './types'

export function createDeck(): Card[] {
  const cards: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({ rank, suit })
    }
  }
  return cards
}

export function shuffle(deck: Card[], rng: Rng): Card[] {
  const next = [...deck]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1))
    const tmp = next[i]
    next[i] = next[j]
    next[j] = tmp
  }
  return next
}

export function draw(deck: Card[], count: number): { cards: Card[]; rest: Card[] } {
  if (count > deck.length) {
    throw new Error(`Cannot draw ${count} from deck of ${deck.length}`)
  }
  return { cards: deck.slice(0, count), rest: deck.slice(count) }
}
```

- [x] **Step 4: Run pass**

```bash
npm test -- src/engine/__tests__/deck.test.ts
```

Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/engine/deck.ts src/engine/__tests__/deck.test.ts
git commit -m "feat(engine): deck create/shuffle/draw with tests"
```

---

### Task 4: Hand evaluation (TDD)

**Files:**
- Create: `src/engine/handEval.ts`, `src/engine/__tests__/handEval.test.ts`

- [x] **Step 1: Failing tests for categories and kickers**

```ts
import { describe, expect, it } from 'vitest'
import { evaluateSeven, compareHands, describeHand } from '../handEval'
import type { Card } from '../types'

const C = (s: string): Card => ({ rank: s[0] as Card['rank'], suit: s[1] as Card['suit'] })

describe('handEval', () => {
  it('ranks royal flush over straight flush', () => {
    const royal = evaluateSeven(['As','Ks','Qs','Js','Ts','2d','3c'].map(C))
    const sf = evaluateSeven(['9s','8s','7s','6s','5s','2d','3c'].map(C))
    expect(compareHands(royal, sf)).toBeGreaterThan(0)
  })

  it('treats A2345 as wheel straight', () => {
    const wheel = evaluateSeven(['As','2d','3c','4h','5s','9d','9c'].map(C))
    expect(describeHand(wheel)).toMatch(/Straight|顺/i)
    const aceHigh = evaluateSeven(['As','Kd','Qc','Jh','Ts','2d','3c'].map(C))
    expect(compareHands(aceHigh, wheel)).toBeGreaterThan(0)
  })

  it('compares pairs with kickers', () => {
    const a = evaluateSeven(['As','Ad','Kd','7c','4h','3s','2d'].map(C))
    const b = evaluateSeven(['As','Ad','Qd','7c','4h','3s','2d'].map(C))
    expect(compareHands(a, b)).toBeGreaterThan(0)
  })

  it('detects full house vs flush', () => {
    const boat = evaluateSeven(['As','Ad','Ac','Kd','Ks','2c','3d'].map(C))
    const flush = evaluateSeven(['As','Ks','9s','7s','2s','3d','4c'].map(C))
    expect(compareHands(boat, flush)).toBeGreaterThan(0)
  })
})
```

- [x] **Step 2: Run fail**

```bash
npm test -- src/engine/__tests__/handEval.test.ts
```

- [x] **Step 3: Implement `handEval.ts`**

Implement:

- `rankValue(rank: Rank): number` (2=2 … A=14)
- `evaluateFive(cards: Card[]): HandScore` → category 0–9 + kicker tuple
- `evaluateSeven(cards: Card[]): HandScore` → best of C(7,5)
- `compareHands(a, b): number`
- `describeHand(score): string` (Chinese names ok)

Category order (high→low): royal(9)/straight-flush(8)/quads(7)/full-house(6)/flush(5)/straight(4)/trips(3)/two-pair(2)/pair(1)/high(0).

Wheel: A can play as 1 only in A2345.

Keep file ≤300 lines; if needed split `handScore.ts` helpers.

- [x] **Step 4: Run pass**

```bash
npm test -- src/engine/__tests__/handEval.test.ts
```

- [x] **Step 5: Commit**

```bash
git add src/engine/handEval.ts src/engine/__tests__/handEval.test.ts
git commit -m "feat(engine): seven-card hand evaluation"
```

---

### Task 5: Side pots (TDD)

**Files:**
- Create: `src/engine/pot.ts`, `src/engine/__tests__/pot.test.ts`

- [x] **Step 1: Failing test**

```ts
import { describe, expect, it } from 'vitest'
import { buildSidePots } from '../pot'
import type { Player } from '../types'

function p(id: string, total: number, status: Player['status']): Player {
  return {
    id, name: id, isHuman: false, stack: 0,
    holeCards: null, betThisStreet: 0, totalBetThisHand: total,
    status, hasActedThisRound: true,
  }
}

describe('buildSidePots', () => {
  it('splits main and side pot for uneven all-ins', () => {
    const players = [
      p('a', 50, 'allIn'),
      p('b', 100, 'allIn'),
      p('c', 100, 'folded'),
    ]
    const pots = buildSidePots(players)
    // a:50, b:100, c:100 folded → main 150 eligible a,b; side 100 eligible b only? 
    // contributions layers: 50*3=150 main eligible non-folded who put >=50 → a,b
    // remaining (50 from b + 50 from c)=100 side eligible b only
    expect(pots).toHaveLength(2)
    expect(pots[0]).toEqual({ amount: 150, eligiblePlayerIds: ['a', 'b'] })
    expect(pots[1]).toEqual({ amount: 100, eligiblePlayerIds: ['b'] })
  })

  it('folded chips stay in pot but not eligible', () => {
    const players = [
      p('a', 100, 'active'),
      p('b', 100, 'folded'),
    ]
    const pots = buildSidePots(players)
    expect(pots).toEqual([{ amount: 200, eligiblePlayerIds: ['a'] }])
  })
})
```

- [x] **Step 2: Implement `buildSidePots(players): Pot[]`**

Algorithm:

1. Collect positive `totalBetThisHand` levels from all players.
2. Sort unique contribution caps ascending.
3. For each layer, amount = (cap - prev) * (number of players with total ≥ cap).
4. eligible = players with status ≠ folded and total ≥ cap.

Throw if total chips inconsistent (optional assert sum pots === sum totals).

- [x] **Step 3: Pass tests + commit**

```bash
npm test -- src/engine/__tests__/pot.test.ts
git add src/engine/pot.ts src/engine/__tests__/pot.test.ts
git commit -m "feat(engine): side pot construction"
```

---

### Task 6: createTable + startHand

**Files:**
- Create: `src/engine/createTable.ts`, `src/engine/startHand.ts`, `src/engine/validateConfig.ts`
- Test: `src/engine/__tests__/handFlow.test.ts` (partial)

- [x] **Step 1: `validateConfig.ts`**

```ts
import { MAX_SEATS, MIN_SEATS, MIN_STACK_BB_MULTIPLIER } from './constants'
import type { TableConfig } from './types'

export function assertTableConfig(config: TableConfig): void {
  if (!Number.isInteger(config.seatCount) || config.seatCount < MIN_SEATS || config.seatCount > MAX_SEATS) {
    throw new Error(`seatCount must be integer ${MIN_SEATS}..${MAX_SEATS}`)
  }
  if (!Number.isInteger(config.sb) || config.sb < 1) throw new Error('sb must be integer >= 1')
  if (!Number.isInteger(config.bb) || config.bb < config.sb) throw new Error('bb must be integer >= sb')
  if (!Number.isInteger(config.startingStack) || config.startingStack < config.bb * MIN_STACK_BB_MULTIPLIER) {
    throw new Error(`startingStack must be >= ${MIN_STACK_BB_MULTIPLIER} * bb`)
  }
}
```

- [x] **Step 2: `createTable`**

Creates `GameState` with `street: 'handOver'`, empty community, players: seat0 human, rest AI names `AI-1..`, stacks = startingStack, `handId: 0`, `buttonIndex: 0`.

- [x] **Step 3: `startHand(state, rng)`**

1. Require all stacks ≥ 0; remove/sit out busted optional later — MVP: if human stack < bb after previous hands, still allow short all-in blinds.
2. `handId += 1`
3. Advance `buttonIndex` (except first hand may keep 0)
4. Reset per-hand fields; restore `status: stack>0 ? active : sittingOut`
5. Shuffle deck; deal 2 hole cards each active player
6. Post SB/BB with short-all-in rule (post min(stack, blind), if stack becomes 0 → allIn)
7. Set `currentBet = max betThisStreet`, `lastFullRaiseSize = bb`, `minRaiseTo = bb + currentBet` for preflop after blinds (standard: min raise to 2bb if BB is currentBet)
8. Set `currentActorIndex` to first active UTG (left of BB)
9. `street = 'preflop'`

Preflop min-raise after blinds: `currentBet = bb (or more if short)`, `lastFullRaiseSize = bb`, `minRaiseTo = currentBet + bb` (if full BB posted).

- [x] **Step 4: Tests**

```ts
it('posts blinds and deals two cards', () => {
  const table = createTable({ seatCount: 3, sb: 5, bb: 10, startingStack: 1000 })
  const state = startHand(table, createSeededRng(1))
  expect(state.street).toBe('preflop')
  expect(state.players.every((p) => p.holeCards?.length === 2)).toBe(true)
  const sbPlayer = state.players[(state.buttonIndex + 1) % 3]
  const bbPlayer = state.players[(state.buttonIndex + 2) % 3]
  expect(sbPlayer.betThisStreet).toBe(5)
  expect(bbPlayer.betThisStreet).toBe(10)
})
```

- [x] **Step 5: Commit**

```bash
git add src/engine/validateConfig.ts src/engine/createTable.ts src/engine/startHand.ts src/engine/__tests__/handFlow.test.ts
git commit -m "feat(engine): createTable and startHand with blinds"
```

---

### Task 7: legalActions + applyAction (betting core)

**Files:**
- Create: `src/engine/legalActions.ts`, `src/engine/betting.ts`, `src/engine/applyAction.ts`
- Test: `src/engine/__tests__/betting.test.ts`, `src/engine/__tests__/reopen.test.ts`

- [x] **Step 1: `getLegalActions(state, playerId): LegalAction[]`**

Rules:

- Only if `currentActorIndex` points to player and status is `active`
- Always allow `fold` if facing bet or always? Standard: fold always allowed when to act (even free fold) — allow fold always
- If `betThisStreet === currentBet` → `check`; else `call` with amount
- `raise` if stack allows `to >= minRaiseTo` and not restricted by short-all-in reopen lock
- Track `raiseOpen` flag on state if needed: when short all-in does not full-raise, set `bettingReopened = false` for players who already acted; simpler approach: maintain `playersWhoCanRaise` or use standard action clock:

**Action completion model:**

- Each street, players need to match `currentBet` and have `hasActedThisRound` true since last full raise
- On full raise: set all other active players `hasActedThisRound = false`
- On short all-in that increases currentBet but not full: do **not** clear hasActed for players who already matched previous bet and acted; they only need to respond if their bet < new currentBet (call/fold), without raise option if `to < minRaiseTo` for a voluntary raise

Implementation detail for no-reopen:

```ts
// In GameState add:
// canRaise: boolean per player OR global playersFacingRaise
```

Add to `Player`:

```ts
mayRaise: boolean // false after short all-in for players who had already acted
```

On full raise: all active others `mayRaise = true`, `hasActedThisRound = false`.  
On short all-in bump: for players with `hasActedThisRound && betThisStreet` was already matched before bump: keep hasActed if they still match? No — if currentBet increases they must respond; set hasActed false only for those behind; **mayRaise stays false** if they already fully acted to previous full raise level.

- [x] **Step 2: `applyAction` pure function**

```ts
export function applyAction(state: GameState, playerId: string, action: PlayerAction): GameState
```

- Throw on illegal action (no silent coerce)
- Never mutate input
- Update stacks, bets, status, log
- Advance actor to next can-act player OR leave street-end for continue

- [x] **Step 3: Tests**

- check only when matched
- call amount correct
- min raise rejects `to < minRaiseTo`
- short all-in does not reopen raise for prior actor

- [x] **Step 4: Commit**

```bash
git commit -m "feat(engine): legal actions and applyAction betting rules"
```

---

### Task 8: continueStreet / showdown / payout

**Files:**
- Create: `src/engine/continueStreet.ts`, `src/engine/showdown.ts`
- Test: extend `handFlow.test.ts`, `sidePot.test.ts`

- [x] **Step 1: Street end detection**

`isBettingRoundComplete(state)`:

- ≤1 player not folded → hand ends early
- All non-folded players are all-in or have acted and matched currentBet

- [x] **Step 2: `continueAfterAction(state, rng)`**

If only one non-folded: award all pots to them, `street = handOver`, set winners.

If betting complete:

- preflop → burn+3 flop
- flop → burn+1 turn
- turn → burn+1 river
- river → showdown

If no one can act (all all-in path): deal remaining board then showdown.

- [x] **Step 3: Showdown**

- `buildSidePots`
- For each pot, evaluate eligible players' best hand, split pot
- Odd chip: award to winner closest to button going left (forward seats)

- [x] **Step 4: Tests for multi-way all-in side pots and wheel**

- [x] **Step 5: Commit**

```bash
git commit -m "feat(engine): street advance, showdown, and payouts"
```

---

### Task 9: projectView + engine barrel

**Files:**
- Create: `src/engine/projectView.ts`, `src/engine/index.ts`

- [x] **Step 1: `projectView(state, humanId): GameView`**

- Hide non-human hole cards unless `street` is showdown/handOver and player not folded (or always show winners)
- Pad community to 5 slots with null
- Attach legalActions for human only when human to act

- [x] **Step 2: Export public API from `index.ts`**

```ts
export * from './types'
export * from './constants'
export { createMathRng, createSeededRng } from './rng'
export { createTable } from './createTable'
export { startHand } from './startHand'
export { getLegalActions } from './legalActions'
export { applyAction } from './applyAction'
export { continueAfterAction } from './continueStreet'
export { projectView } from './projectView'
export { isHandOver } from './continueStreet'
```

- [x] **Step 3: Integration test: play forced actions until handOver with seed**

- [x] **Step 4: Commit**

```bash
git commit -m "feat(engine): projectView and public engine API"
```

---

### Task 10: AI personas

**Files:**
- Create: `src/ai/personas.ts`, `src/ai/decide.ts`

- [x] **Step 1: Persona weights**

```ts
export type Persona = {
  id: PersonaId
  vpip: number      // chance to continue vs bet preflop when weak
  aggression: number
  bluff: number
}
```

- [x] **Step 2: `decide(state, playerId, persona, rng): PlayerAction`**

1. Read `getLegalActions`
2. Crude strength: high card / pair / suited connector / made hand from hole+board using evaluate when board length ≥ 3 else preflop chart buckets
3. Pick fold/check/call/raise-to discrete sizes: `minRaiseTo`, `min(max, floor(pot*0.5 + currentBet))`, pot, all-in
4. Must return only legal action; if raise chosen but not legal, fall through to call/check — **wait**: no silent wrong path — pick among legal only by scoring each legal option

- [x] **Step 3: Unit test: decide always returns member of legalActions**

- [x] **Step 4: Commit**

```bash
git commit -m "feat(ai): persona-based action selection"
```

---

### Task 11: Persistence

**Files:**
- Create: `src/app/persistence.ts`

- [x] **Step 1: Implement load/save**

```ts
export type PersistedMeta = {
  version: 1
  settings: {
    seatCount: number
    sb: number
    bb: number
    startingStack: number
    aiStyle: AiStyle
  }
  stats: { handsPlayed: number; handsWon: number }
}

export function loadMeta(): PersistedMeta
export function saveMeta(meta: PersistedMeta): void
export function defaultMeta(): PersistedMeta
```

- Invalid JSON or bad version → throw or return default? **Spec: no silent degrade** — on corrupt data throw at load boundary and UI shows toast "存档损坏，已使用默认设置" only if user accepts reset action. Prefer: `loadMeta()` returns `Result`; UI explicitly resets.

Simplest compliant approach:

```ts
export function loadMeta(): PersistedMeta {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultMeta()
  const parsed = JSON.parse(raw) as PersistedMeta
  assertMeta(parsed) // throws if invalid
  return parsed
}
```

- [x] **Step 2: Commit**

```bash
git commit -m "feat(app): localStorage settings and stats"
```

---

### Task 12: GameController / session hook

**Files:**
- Create: `src/app/useGameSession.ts`, `src/app/GameController.tsx`

- [x] **Step 1: Session API**

```ts
type Session = {
  view: GameView | null
  phase: 'idle' | 'playing' | 'handOver'
  startTable: (config: TableConfig, aiStyle: AiStyle) => void
  dispatch: (action: PlayerAction) => void
  nextHand: () => void
  leaveTable: () => void
  error: string | null
}
```

- [x] **Step 2: Behavior**

- `startTable`: createTable → startHand → projectView; assign personas from aiStyle
- `dispatch`: only if human actor; applyAction → continueAfterAction loop until human to act or handOver
- AI turns: schedule timeout AI_THINK_MIN_MS..MAX with cleanup on unmount/leave
- On handOver: update stats (handsPlayed++, handsWon if human in winners)
- Same table nextHand: startHand with existing stacks (do not reset to startingStack)
- leaveTable: clear timers; stacks discarded

- [x] **Step 3: Manual smoke via node script optional**

Write `src/engine/__tests__/autoPlay.test.ts` that auto-plays 10 hands with AI decide + seed.

- [x] **Step 4: Commit**

```bash
git commit -m "feat(app): game session controller with AI timing"
```

---

### Task 13: Design tokens + AppShell

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/shell.css`, `src/styles/pages.css`
- Create: `src/app/components/AppShell.tsx`, `Brand.tsx`, `Panel.tsx`, `Button.tsx`, `Modal.tsx`, `Toast.tsx`
- Modify: `src/main.tsx`, `src/App.tsx`

- [x] **Step 1: Port tokens from spec (牌宗-aligned)**

```css
:root {
  --bg: #07090d;
  --bg2: #12161f;
  --panel: rgba(16, 20, 28, 0.82);
  --panel-border: rgba(212, 175, 55, 0.28);
  --gold: #d4af37;
  --gold-light: #f3e0a0;
  --gold-dim: #8a7340;
  --felt: #0f3d32;
  --felt-deep: #0a2a22;
  --felt-edge: #1a5c4a;
  --red: #c23b2e;
  --text: #efe8d8;
  --muted: #8b8794;
  --green: #3dcf9a;
  --danger: #f07178;
  --card-w: 74px;
  --card-h: 104px;
  --radius: 16px;
  --font: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
  --display: "Noto Serif SC", "Songti SC", serif;
  --shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
  --header-h: 56px;
}
```

Include Google fonts like 牌宗: Noto Sans SC + Noto Serif SC (no Ma Shan Zheng required).

- [x] **Step 2: bg-layer structure in AppShell**

Match 牌宗: radial glow + gold grid + noise; header with Brand 印 + Mipock title + nav.

- [x] **Step 3: Commit**

```bash
git commit -m "feat(ui): ink-gold tokens and app shell"
```

---

### Task 14: Home / Setup / Help pages

**Files:**
- Create pages + `SetupForm.tsx`

- [x] **Step 1: HomePage** — CTA 入座开打, stats, settings summary; no bankroll continue

- [x] **Step 2: SetupForm** — seats 3–6, blinds presets + custom, stack, AI style; validate with `assertTableConfig`

- [x] **Step 3: HelpPage** — flow, hand ranks, actions in Chinese short sections

- [x] **Step 4: Wire simple client route state in App** (`home | setup | table | help`)

- [x] **Step 5: Commit**

```bash
git commit -m "feat(ui): home, setup, and help screens"
```

---

### Task 15: Table UI components

**Files:**
- Create: CardView, Seat, FeltTable, CommunityCards, PotDisplay, ActionBar, RaiseControls, ActionLog
- Create: `src/styles/table.css`
- Create: `TablePage.tsx`

- [x] **Step 1: CardView** — CSS card face/back; red/black suits; size via CSS vars

- [x] **Step 2: FeltTable + Seat ring** — oval felt, seat positions via % coordinates for 3–6 seats

- [x] **Step 3: ActionBar** — buttons from legalActions only; disabled otherwise; RaiseControls slider in `to` semantics with ½ pot / pot / max

- [x] **Step 4: Hand over Modal** — winners, pot splits, hand names; buttons 下一手 / 回大厅

- [x] **Step 5: Connect TablePage to useGameSession**

- [x] **Step 6: Commit**

```bash
git commit -m "feat(ui): table layout and action bar wired to engine"
```

---

### Task 16: Polish + acceptance

**Files:**
- Modify CSS/components as needed

- [x] **Step 1: Animations** — actor gold pulse; AI thinking label; deal stagger optional CSS

- [x] **Step 2: Run full test suite**

```bash
npm test
npm run build
```

Expected: all engine tests green; production build ok.

- [x] **Step 3: Manual checklist**

- Home → Setup → play full hand → next hand keeps stacks
- Short all-in / side pot smoke if possible via forced test
- Refresh loses in-progress hand; settings/stats remain
- Illegal buttons not clickable

- [x] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: Mipock single-player holdem MVP"
```

---

## Spec Coverage Checklist

| Spec area | Tasks |
|-----------|-------|
| Engine layering | 2–9 |
| NLHE streets / blinds / order | 6–8 |
| Side pots | 5, 8 |
| Min-raise / short all-in no reopen | 7 |
| Hand ranks + wheel | 4 |
| AI personas | 10 |
| Persistence settings/stats | 11 |
| Same-table stack retention | 12 |
| 牌宗 UI tokens/shell | 13–15 |
| Home/Setup/Help/Table | 14–15 |
| Vitest + 60s timeout | 1, all test steps |
| No 2-max / config validation | 6, 14 |

## Placeholder / consistency notes for implementers

- Always use `raise.to` as **street total commitment**.
- Never copy 牌宗 `assets/` or game JS.
- Do not add heads-up logic.
- Do not persist `GameState`.
- Prefer throw on illegal engine ops; UI only sends legal actions.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-18-singleplayer-holdem.md`.

**Two execution options:**

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks  
2. **Inline Execution** — execute tasks in this session with checkpoints  

Which approach?
