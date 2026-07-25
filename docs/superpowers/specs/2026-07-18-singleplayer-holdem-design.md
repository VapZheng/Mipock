# Mipock 单机德州扑克 — 设计文档

- **日期**: 2026-07-18
- **状态**: Approved（2026-07-18）
- **产品名**: Mipock
- **形态**: 浏览器单机网页（1 名玩家 vs AI，无后端）

---

## 1. 背景与目标

### 1.1 背景

从零构建一款可在浏览器中游玩的无限注德州扑克（No-Limit Hold'em）单机程序。仓库当前为空项目，无历史代码约束。

### 1.2 目标

- 能完整打完一手牌：发牌 → 各街下注 → 摊牌/收池 → 进入下一手
- 规则正确：含边池、全下、最小加注、牌型比较与平分池
- UI 采用「水墨金漆」暗色卡牌气质（视觉语言参考 [ningbainb/paizhong](https://github.com/ningbainb/paizhong)）
- 纯前端静态部署；进度与设置保存在 `localStorage`

### 1.3 非目标（首版不做）

- 多人对战、房间、账号、登录
- 充值、锦标赛、多桌
- GTO / 强化学习强 AI
- 原生移动 App、i18n（UI 仅中文）
- 直接依赖或拷贝牌宗仓库的美术资源与业务代码

### 1.4 成功标准

- Engine 核心规则有自动化测试（见 §11）
- 无头或 UI 下连续打完 10 手：不卡死、无负筹码、不出现「轮到行动但无合法按钮」
- 桌面宽度 ≥1280 下布局完整可用；窄屏可玩但不追求完美
- 刷新后可恢复 **设置与战绩**；**进行中的一手不恢复**（刷新即丢当前手）
- 筹码口径：从 Setup「开始」开桌时全员 = `startingStack`；同桌连续手保留 stack；无跨会话 bankroll

---

## 2. 方案选型

### 2.1 备选

| 方案 | 描述 | 结论 |
|------|------|------|
| A. 纯前端单体 | 规则与 UI 写在一起 | 最快出 demo，后期难测难拆 |
| **B. 纯前端 + 规则引擎分层** | `engine` 与 `ui` 分离 | **采用** |
| C. 本地轻服务端 | 本地 Node 管状态 | 单机过重，延后到多人需求时再评估 |

### 2.2 决定

采用 **方案 B**：

- `PokerEngine`：纯逻辑、可单测、无 DOM
- `GameController`：驱动状态机、AI 调度、动画节奏
- `UI`：只读视图模型 + 派发玩家动作

---

## 3. 产品范围（MVP）

| 能力 | 规格 |
|------|------|
| 人数 | 3 / 4 / 5 / 6 人桌（1 人类 + 2～5 AI） |
| 规则 | 标准无限注德州（NLHE） |
| 盲注 | 预设 5/10、10/20，可自定义；默认 5/10 |
| 起始筹码 | 默认 1000，可配置；开桌时全员重置为该值 |
| 玩家操作 | 弃牌 / 过牌 / 跟注 / 加注 / 全下 |
| 牌局阶段 | preflop → flop → turn → river → showdown → handOver |
| 边池 | 支持多人 all-in 边池 |
| AI | 简单 persona（稳健 / 松凶 / 混合），非 GTO |
| 持久化 | `localStorage`：设置 + 战绩；无跨会话筹码 |
| 同桌多手 | 连续下一手保留各人 stack；回大厅再开则重置 |
| 禁入 | 2 人桌 / heads-up 特例（设置页不提供） |
| 语言 | 中文 UI |

---

## 4. 信息架构与页面

### 4.1 页面流

```
Home（开始页）
  → Setup（开局设置）
  → Table（牌桌对局）
       → 局末结算 Modal → 下一手 / 回大厅
  → Help（玩法说明，可从顶栏进入）
```

### 4.2 开始页

- 主 CTA：入座开打（进入 Setup 或沿用上次设置直接开桌）
- 副操作：玩法说明
- 侧栏面板：当前默认设置摘要 + 简单战绩（总局数 / 胜局）
- **不做**「继续上次筹码 / 跨局带码」；文案避免暗示刷新可恢复进行中的一手

### 4.3 设置页

- 座位数：3 / 4 / 5 / 6（**无 2 人**）
- 盲注：5/10 · 10/20 · 自定义（整数；校验见 §8.2 / §14）
- 起始筹码：默认 1000；须满足 `startingStack ≥ 40 × BB`
- AI 风格：稳健 / 松凶 / 混合
- 操作：返回 · 开始（开始时全员 stack = `startingStack`）

### 4.4 牌桌页

见 §6 UI 布局。

### 4.5 规则说明

- 章节：游戏流程 / 牌型大小 / 操作说明
- 以短句说明为主，避免术语堆砌

---

## 5. 架构

### 5.1 分层

```
┌─────────────────────────────────────┐
│  UI (React)                         │
│  只读 GameView · 点击 → dispatch    │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│  GameController                     │
│  状态机推进 · AI 定时 · 动画节奏     │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│  PokerEngine（纯函数 / 不可变）       │
│  deck · pot · betting · hand-eval   │
│  applyAction(state, action) → state │
└─────────────────────────────────────┘
         ▲
         │ 只读 state
┌────────┴────────┐
│  AI decide()    │
└─────────────────┘
```

### 5.2 原则

- Engine **无 DOM**；随机数通过注入的 RNG，便于测试
- UI **不写规则**；按钮可用性来自 `legalActions`
- 不可变状态：`applyAction` 返回新 state，不就地修改入参
- 业务逻辑不硬编码具体 UI 组件

### 5.3 目录结构

```text
src/
  engine/
    types.ts
    deck.ts
    handEval.ts
    pot.ts
    betting.ts
    createHand.ts
    applyAction.ts
    legalActions.ts
    showdown.ts
  ai/
    decide.ts
    personas.ts
  app/
    GameController.tsx
    store.ts
    pages/
      HomePage.tsx
      SetupPage.tsx
      TablePage.tsx
      HelpPage.tsx
    components/
      AppShell.tsx
      Brand.tsx
      Panel.tsx
      Button.tsx
      Card.tsx
      Seat.tsx
      FeltTable.tsx
      CommunityCards.tsx
      PotDisplay.tsx
      ActionBar.tsx
      RaiseControls.tsx
      ActionLog.tsx
      Modal.tsx
      Toast.tsx
      SetupForm.tsx
  styles/
    tokens.css
    shell.css
    table.css
  main.tsx
```

### 5.4 技术选型

| 层 | 选择 |
|----|------|
| 构建 | Vite + TypeScript |
| UI | React |
| 样式 | CSS 变量 + CSS Modules（或全局分层 CSS，tokens 对齐牌宗） |
| 状态 | Engine + React 状态（`useReducer` 或轻量 store）；不上 Redux |
| 测试 | Vitest（engine 优先） |
| 部署 | 静态站点 |

说明：首版样式以 **CSS 变量 design tokens** 为主，视觉对齐牌宗；不强制引入 Tailwind，避免与「牌宗式分层 CSS」两套体系打架。若实现阶段更熟 Tailwind，可用 Tailwind 映射同一套 token，但 token 语义保持一致。

---

## 6. UI 设计（参考牌宗视觉语言）

### 6.1 气质

- **水墨金漆 · 东方暗色卡牌桌**，非赌场霓虹风
- 继承牌宗：深底、金描边、毛玻璃顶栏、半透明面板、克制动效
- 玩法区改为：椭圆牌桌 + 座位环 + 公共牌 + 底池 + 底栏操作

### 6.2 Design Tokens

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

### 6.3 全局壳

- 背景：`bg-layer` = 径向暗光 + 弱金色网格 + 轻噪点
- 顶栏：品牌印 + 衬线标题「Mipock」+ 导航（规则 / 设置 / 音效开关预留）
- 屏结构：`#app` + 多 `screen`（Home / Setup / Table / Help）

### 6.4 牌桌布局（桌面 ≥1280）

```
┌─ header: 盲注 | 底池 | Hand #n | 导航 ──────────────┐
├──────────┬────────────────────────────┬────────────┤
│ 行动日志  │     椭圆 Felt + 金环         │ 本街信息    │
│          │  AI 座位环绕                 │ 当前最高注  │
│          │  中央：公共牌 + 底池数字       │ 需跟注     │
│          │  底部：玩家座位 + 手牌         │ 本手投入    │
├──────────┴────────────────────────────┴────────────┤
│ ActionBar: 弃牌 | 过牌/跟注 | 加注滑条 | 快捷 | 全下   │
└────────────────────────────────────────────────────┘
```

中等宽度：一侧栏收为抽屉。  
窄屏：座位缩为顶区头像条；操作栏固定底部；首版以桌面为完成标准。

### 6.5 组件行为要点

| 组件 | 要点 |
|------|------|
| `Seat` | 昵称、筹码、状态（弃牌变暗 / all-in 金标 / 当前行动金呼吸边框）；AI 显示牌背 |
| `Card` | 红黑花色；固定宽高；公共牌用桌面尺寸 |
| `CommunityCards` | 5 槽位；未发为空槽虚线金框 |
| `PotDisplay` | 主池大数字；边池时附小字列表 |
| `ActionBar` | 非法按钮 disabled；误点整栏 shake |
| `RaiseControls` | 滑条 + ½ pot / pot / max |
| `Modal` | 全下确认、局末结算 |
| `Toast` | 轻提示（非法、信息） |
| `ActionLog` | 最近行动（谁在何街做了什么） |

### 6.6 动效（克制）

| 事件 | 反馈 |
|------|------|
| 轮到玩家 | 操作栏可用 + 座位金边 pulse |
| AI 行动 | 延迟 400–900ms 再落子，座位显示思考 |
| 发牌 | 短位移 + fade，牌间约 120ms |
| 非法操作 | shake + toast |
| 赢池 | 筹码数字滚动 + 短暂金闪 |
| 交互 hover | 约 0.15s 边框/亮度变化 |

### 6.7 资源策略

- **首版**：CSS/SVG 绘制牌面与牌背；桌面用 CSS 渐变 felt，不依赖外部位图包
- **禁止**：直接拷贝牌宗 `assets/` 商用/未授权资源
- 后续若自绘或获授权素材，再替换 felt / 牌背 / 印章位图

### 6.8 UI 与 Engine 边界

```text
Engine/Controller
  → GameView（只读投影）
       seats[].displayCards   // 非己且未摊牌 → 背面
       legalActions
       callAmount / minRaise / maxRaise
       potLabel / streetLabel / actionLog
UI
  → dispatch(PlayerAction)
```

跟注额、是否可过牌等 **全部由 engine 计算**，UI 只展示。

---

## 7. 领域模型与 Engine API

### 7.1 核心类型

```ts
type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown' | 'handOver'

type Suit = 's' | 'h' | 'd' | 'c'
type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A'
type Card = { rank: Rank; suit: Suit }

type PlayerStatus = 'active' | 'folded' | 'allIn' | 'sittingOut'

type Player = {
  id: string
  name: string
  isHuman: boolean
  stack: number
  holeCards: Card[] | null
  betThisStreet: number
  totalBetThisHand: number
  status: PlayerStatus
}

type Pot = {
  amount: number
  eligiblePlayerIds: string[]
}

type PlayerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; to: number } // 语义：本街投入达到 to（含已投入部分）
  | { type: 'allIn' }

type GameState = {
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
  currentBet: number          // 本街最高单人投入
  minRaiseTo: number          // 合法加注的最小「to」
  lastFullRaiseSize: number   // 上次完整加注增量，用于 min-raise
  lastAggressorIndex: number | null
  winners: WinnerInfo[] | null
  actionLog: ActionLogEntry[]
}

type LegalAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call'; amount: number }
  | { type: 'raise'; minTo: number; maxTo: number }
  | { type: 'allIn'; amount: number }
```

**加注语义约定（写死）**：`raise.to` 表示该玩家 **本街总投入** 要达到的目标值，而不是「再追加多少」。UI 滑条与文案按此解释。

### 7.2 Engine API

| 函数 | 职责 |
|------|------|
| `createTable(config)` | 创建牌桌级配置与玩家列表 |
| `startHand(state, rng)` | 下盲、洗牌、发手牌，进入 preflop |
| `getLegalActions(state, playerId)` | 合法动作列表 |
| `applyAction(state, playerId, action)` | 校验并应用动作，返回新 state |
| `continueAfterAction(state, rng)` | 若本街结束则发公共牌或进摊牌/发奖 |
| `isHandOver(state)` | 是否一手结束 |
| `projectView(state, humanId)` | 生成 UI 用只读视图（藏他人手牌） |

实现时可将 `continueAfterAction` 拆成更小纯函数，但对外保持「UI/Controller 不拼规则细节」。

### 7.3 一局状态机

```text
startHand
  → postBlinds
  → dealHole
  → betting(preflop)
  → dealFlop → betting(flop)
  → dealTurn → betting(turn)
  → dealRiver → betting(river)
  → showdown → payout
  → handOver
  → (下一手) startHand
```

- 任意时刻仅剩 1 名未弃牌玩家：立即赢下全部相关底池，不强制摊牌（可做可选展示弃牌胜）。
- 全员 all-in 且无更多可行动玩家：提前发完公共牌进入 showdown。

---

## 8. 规则细则（必须实现并测）

### 8.1 行动顺序

- 翻前：大盲下一位（UTG）先行动
- 翻后：按钮位下一位（通常是小盲位，若已弃则顺延）先行动

### 8.2 盲注

- 按钮位确定后：按钮下一位下小盲，再下一位下大盲
- **MVP 禁止 2 人桌**；不实现 heads-up 盲注/行动特例。未来若支持须单开需求补顺序
- **盲注不足（强制）**：若玩家 stack 不足以支付应下盲注，则 **有多少下多少，并立即 all-in**；该盲注仍计入 `betThisStreet` / `totalBetThisHand` 与底池
- **自定义盲注校验（Setup 拒绝非法配置）**：
  - `SB`、`BB`、`startingStack` 均为正整数
  - `BB ≥ SB ≥ 1`
  - 推荐 UI 强制 `BB === 2 × SB`（预设档满足）；若允许任意 BB，仍须 `BB ≥ SB`
  - `startingStack ≥ 40 × BB`（保证至少可玩若干手；过松桌无趣）

### 8.3 过牌 / 跟注 / 加注

- `currentBet === betThisStreet` 时可 check，否则只能 call / fold / raise / allIn
- call 金额 = `min(stack, currentBet - betThisStreet)`
- 加注必须满足 `to >= minRaiseTo`，且 `to <= betThisStreet + stack`
- **完整加注（full raise）**：本街投入增量 `raiseSize = to - currentBet`（对加注者）满足 `raiseSize ≥ lastFullRaiseSize`（翻前初始 `lastFullRaiseSize = BB`，翻后新街重置为 `BB`）
- **短 all-in 不 reopen（强制）**：
  - 允许 all-in 到任意 `to ≤ betThisStreet + stack`，即使 `to < minRaiseTo`
  - 若该 all-in **不构成 full raise**，则：更新 `currentBet`，但 **不** 更新 `lastFullRaiseSize` / `minRaiseTo` 为新的完整加注门槛；已完成行动的玩家面对此短 all-in **不可再 raise**，仅可 fold / call（或 all-in call）
  - 若构成 full raise：正常 reopen，更新 `lastFullRaiseSize` 与 `minRaiseTo`
- 新街开始：所有人 `betThisStreet = 0`，`currentBet = 0`，`minRaiseTo = BB`，`lastFullRaiseSize = BB`（或等价：首个自愿下注至少 BB，加注增量至少 BB——实现时与测试写死同一套）

### 8.4 边池

- 按玩家本手总投入层级切分主池与边池
- 每池仅 `eligible`（未弃牌且投入覆盖该层）的玩家比牌
- 已弃牌玩家筹码留在池中但不参与争夺

### 8.5 牌型

从高到低：

1. 皇家同花顺  
2. 同花顺  
3. 四条  
4. 葫芦  
5. 同花  
6. 顺子（A-2-3-4-5 为最小顺，A 可作 1）  
7. 三条  
8. 两对  
9. 一对  
10. 高牌  

比较时含踢脚。平分池时按池内金额整除；**奇数筹码**给 `button` 起顺时位置更靠前的获胜者（实现时写死并测一例）。

### 8.6 牌型实现

- 自研 `handEval`（推荐，依赖少、可测）
- 不强制引入 `pokersolver`；若引入须隔离在 adapter 内

---

## 9. AI 设计（首版）

### 9.1 Persona

| ID | 倾向 |
|----|------|
| `tight` | 入局紧，加注少 |
| `loose` | 入局松，常跟注 |
| `maniac` | 高频率加注/诈唬 |

设置页「混合」= 各 AI 随机分配 persona。

### 9.2 决策

输入：

- 合法动作列表
- 简化牌力分（高牌 / 一对+ / 强听牌等粗分）
- 底池与需跟注额（粗 pot odds）
- persona 权重 + 随机扰动

输出：一个合法 `PlayerAction`（加注尺度取 0.5pot / pot / all-in 等离散档）。

### 9.3 节奏

- 决策前延迟均匀随机 **400–900ms**
- 不在 engine 内 sleep；由 `GameController` 调度

---

## 10. 持久化

`localStorage` 键：`mipock_meta_v1`

```ts
type PersistedMeta = {
  version: 1
  settings: {
    seatCount: number       // 3..6
    sb: number
    bb: number
    startingStack: number
    aiStyle: 'tight' | 'loose' | 'mixed'
  }
  stats: {
    handsPlayed: number
    handsWon: number        // 玩家作为赢家分得任意底池的手数（平分也计）
  }
}
```

### 10.1 MVP 口径（写死）

| 项 | 行为 |
|----|------|
| 设置 | 持久化；Setup 默认读上次 |
| 战绩 | `handsPlayed` / `handsWon` 累加持久化 |
| 筹码 | **不**持久化跨局 bankroll；每次「开始」全员 = `startingStack` |
| 进行中一手 | **不**持久化 `GameState`；刷新 = 丢当前手，回 Home/Setup |
| 局与局之间（同一次牌桌会话） | 同桌连续多手时，**保留本桌 stack 变化**（输赢后继续下一手）；仅「退出回大厅再开」时按 `startingStack` 重置 |

说明：同桌连续手保留 stack，与「不做跨会话 bankroll」不冲突——刷新或离开牌桌会话即结束，不写回长期筹码。

### 10.2 文案约束

- 开始页 / 设置页不出现「继续上次筹码」
- 帮助或首次提示可一句：刷新页面将结束当前手牌

---

## 11. 测试计划

### 11.1 Engine 单测（必须）

- 洗牌后 52 张无重复；注入 RNG 可复现
- 翻前 UTG 首动；翻后正确首动位；跳过已弃牌 / all-in
- check / call / fold 合法性；非法动作明确失败（非静默）
- min-raise 与短 all-in 不 reopen
- 盲注不足 → 部分下盲并 all-in
- 2～3 人 all-in 边池切分与发奖
- 全员 all-in 后提前 runout 到摊牌
- 顺子 wheel（A2345）与 A 高顺
- 同花/四条/葫芦比较与踢脚
- 平分池与奇数筹码分配一例
- 仅一人未弃牌时提前结束（不发完公共牌）

### 11.2 手工验收

- 从 Home → Setup → 完整一手 → 下一手
- 非法按钮不可点；误触有反馈
- 刷新后设置与 stats 仍在

### 11.3 超时

后端/单测命令单次硬超时 60s（符合仓库全局约定）。

---

## 12. 质量与工程约束

对齐仓库全局规则：

- 函数 ≤50 行；文件 ≤300 行；嵌套 ≤3；位置参数 ≤3；圈复杂度 ≤10
- 无魔法数：盲注默认、延迟区间、牌尺寸等全部命名常量
- 禁止静默降级与假成功路径；规则错误应抛出或返回明确错误
- 不硬编码密钥（本项目无后端密钥需求）

---

## 13. 实现分期（供后续 plan 拆解）

| 阶段 | 交付 |
|------|------|
| P0 | 工程脚手架 + tokens/壳 + Engine 类型与 createHand/applyAction 骨架 |
| P1 | 下注合法性 + 边池 + showdown + 单测绿灯 |
| P2 | GameController + AI + 可 CLI/无头打完一手 |
| P3 | 牌桌 UI（Felt/Seat/Card/ActionBar）接通真实 state |
| P4 | Home/Setup/Help、持久化、动效与桌面抛光 |

---

## 14. 开放决定（已拍板）

| 项 | 决定 |
|----|------|
| 产品名 | Mipock |
| 架构 | 纯前端 + Engine 分层 |
| UI 气质 | 牌宗式水墨金漆暗色，不抄资源 |
| 加注语义 | `raise.to` = 本街总投入目标 |
| 短 all-in | 不 reopen 完整加注权 |
| 人数 | MVP 3～6；设置页禁用 2 人 / 无 heads-up |
| 筹码 | 同桌连续手保留 stack；退出或刷新后下次开桌按 `startingStack` 重置全员；无跨会话 bankroll |
| 盲注不足 | 有多少下多少并 all-in |
| 自定义盲注 | 正整数；`BB ≥ SB ≥ 1`；`startingStack ≥ 40×BB` |
| 牌面资源 | 首版 CSS/SVG |
| 牌型库 | 自研 handEval；pokersolver 仅可选测试对照 |
| 刷新 | 丢当前手；保留 settings + stats |

---

## 15. 开源参考调研

> 原则：**只借鉴结构与规则思路，不拷贝资源与业务代码**。引擎自研；UI 气质对齐牌宗，牌面用自绘 CSS/SVG。

### 15.1 UI 主参考（必看）

| 项目 | 说明 | 可借鉴 | 不要照搬 |
|------|------|--------|----------|
| [ningbainb/paizhong](https://github.com/ningbainb/paizhong) | 纯静态 HTML/CSS/JS 单机卡牌；在线试玩：https://ningbainb.github.io/paizhong/ | 水墨金漆 tokens（`--bg/#07090d`、`--gold/#d4af37`、felt 绿）；`bg-layer` 径向光+网格+噪点；顶栏品牌印+导航；`screen` 多界面切换；`localStorage` 存档键模式；CSS 分层（`game/shell/feel/polish/mobile`） | 斗地主压牌玩法、关卡/奇牌/成就、`assets/` 位图与印章、业务 JS |

### 15.2 规则与牌力（引擎思路）

| 项目 | Stars/语言 | 可借鉴 | 备注 |
|------|------------|--------|------|
| [goldfire/pokersolver](https://github.com/goldfire/pokersolver) | ~435 · JS · MIT | 7 张牌评牌、比较赢家、描述文案 API 形状 | 首版**不直接依赖**；可作自研 `handEval` 对照测试 oracle |
| [brunoscopelliti/poker-holdem-engine](https://github.com/brunoscopelliti/poker-holdem-engine) | ~122 · JS · MIT | 桌态/街/行动推进的 engine 边界切分 | 学习模块边界，不整库接入 |
| [eliraz-refael/texasHoldem-ts](https://github.com/eliraz-refael/texasHoldem-ts) | 小 · TS | TS 类型建模与 engine 组织 | 体量小，作类型参考 |
| [NikolayIT/TexasHoldemGameEngine](https://github.com/NikolayIT/TexasHoldemGameEngine) | ~155 · C# | 完整规则引擎结构、边池/摊牌流程文档价值 | 非 JS；只读设计 |

### 15.3 AI / 研究向（首版弱参考）

| 项目 | 说明 | 首版态度 |
|------|------|----------|
| [bupticybee/TexasSolver](https://github.com/bupticybee/TexasSolver) | 高性能 GTO solver | **不做** GTO；远期可选 |
| [dickreuter/neuron_poker](https://github.com/dickreuter/neuron_poker) | RL + OpenAI Gym 环境 | 只借鉴「环境/状态观测」概念；不做训练管线 |
| [rosbo/texas-holdem-poker-ai](https://github.com/rosbo/texas-holdem-poker-ai) | hand strength / opponent model | persona 启发式可参考简化公式 |

### 15.4 前端演示（弱参考）

| 项目 | 说明 | 可借鉴 |
|------|------|--------|
| [kmurf1999/HoldemSolver](https://github.com/kmurf1999/HoldemSolver) | React + TS 的 solver 前端 | React 组件拆分、范围/结果面板布局；**不是**完整牌桌对局 |

### 15.5 本项目最终策略

1. **UI**：牌宗视觉语言 + 椭圆牌桌交互布局（自绘）
2. **Engine**：自研不可变 `applyAction` 状态机 + 自研 `handEval`
3. **测试**：关键牌型/比较用例可用 pokersolver 作可选对照，不进运行时依赖
4. **AI**：三档 persona 启发式，非 solver/RL

---

## 16. 风险与实现注意

### 16.1 规则高风险区（优先单测）

1. 边池分层与 eligible
2. min-raise / `lastFullRaiseSize` / 短 all-in 不 reopen
3. 行动权跳过（fold / all-in / 离座）
4. 街结束推进 vs 仅一人未弃提前收池 vs all-in runout

### 16.2 Controller 防卡死

- 仅当 `currentActor` 为人类且未在动画锁定期时接受 UI dispatch
- AI 定时器在离开牌桌、开新局、卸载时必须清理
- 每次推进后断言：若未 `handOver` 且存在可行动玩家，则 `legalActions` 非空

### 16.3 UI

- 只借牌宗 tokens / 壳层结构；椭圆牌桌与 ActionBar 自研
- 结算 Modal 必须展示主池/边池归属与牌型，避免边池场景误解
- AI 定位为练习桌 persona，不承诺 GTO 强度

### 16.4 工程

- `applyAction` / `handEval` / `pot` 从一开始按文件拆分，遵守 ≤300 行/文件
- 禁止静默 fallback；非法动作失败要可见
- 实现顺序：P1 规则测绿 → P2 无头 10 手 → P3 牌桌 UI，避免「界面先漂亮规则后补」

---

## 17. 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-18 | 初稿：单机 NLHE + 方案 B + 牌宗风 UI |
| 2026-07-18 | 补充 GitHub 开源调研清单与借鉴边界 |
| 2026-07-18 | 优化：统一筹码/持久化口径；补盲注不足、reopen、校验与风险节 |
