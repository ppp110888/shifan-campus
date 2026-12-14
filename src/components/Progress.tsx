import { useState } from 'react'
import type { Status } from '../../shared/model'

const steps = [
  { title: '公告发布', description: '公告已上墙，可提交物品特征。' },
  { title: '核对交接', description: '发布者核实认领说明，与对方约定交接。' },
  { title: '物品归还', description: '完成线下交接后，发布者确认归还。' },
]
const index: Record<Status, number> = { open: 0, pending: 1, returned: 2 }

export function Progress({ status }: { status: Status }) {
  const [expanded, setExpanded] = useState(false)
  return <section className="progress" aria-label="认领进度">
    <div className="progress-head"><h3>认领进度</h3>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? '收起说明' : '了解流程'}
      </button>
    </div>
    <ol>{steps.map((step, position) => <li key={step.title}
      aria-current={position === index[status] ? 'step' : undefined}
      data-done={position < index[status]}>
      <span className="step-dot" aria-hidden="true">{position < index[status] ? '✓' : position + 1}</span>
      <strong>{step.title}</strong>
      {expanded && <small>{step.description}</small>}
    </li>)}</ol>
  </section>
}
