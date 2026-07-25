import { Panel } from '../components/Panel'

export function HelpPage() {
  return (
    <div className="help-layout">
      <Panel>
        <div className="help-section">
          <h3>游戏流程</h3>
          <p>每手牌：下盲 → 发手牌 → 翻前下注 → 翻牌/转牌/河牌 → 摊牌或弃牌收池。</p>
        </div>
        <div className="help-section">
          <h3>操作</h3>
          <ul>
            <li>弃牌：放弃本手</li>
            <li>过牌：无人下注时可过</li>
            <li>跟注：匹配当前最高投入</li>
            <li>加注：本街总投入提高到目标值</li>
            <li>全下：投入全部筹码</li>
          </ul>
        </div>
      </Panel>
      <Panel>
        <div className="help-section">
          <h3>牌型（大到小）</h3>
          <p>皇家同花顺、同花顺、四条、葫芦、同花、顺子、三条、两对、一对、高牌。</p>
        </div>
        <div className="help-section">
          <h3>练习桌说明</h3>
          <p>AI 为风格启发式，非 GTO。适合熟悉规则与节奏。</p>
        </div>
      </Panel>
    </div>
  )
}
