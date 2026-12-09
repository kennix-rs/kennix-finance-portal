import { BellRing } from 'lucide-react'
import type { Line } from '../types'
import { formatDay, STATUS_TONE } from '../lib/utils'
import { Badge } from './ui'

export function LineStatus({ line }: { line: Line }) { return <Badge tone={STATUS_TONE[line.status] ?? 'slate'}>{line.status}</Badge> }

/** When the payment is expected: paid on, due by (moved by Finance or 7 days after it was raised) or planned for. */
export function LineDate({ line }: { line: Line }) {
  if (line.status === 'Paid') return <span>Paid{line.payments.at(-1)?.paidOn ? ` ${formatDay(line.payments.at(-1)!.paidOn)}` : ''}</span>
  if (line.dueOn) return <span className={line.status === 'Overdue' ? 'font-semibold text-red-700' : ''}>{line.status === 'Overdue' ? 'Was due' : 'Due by'} {formatDay(line.dueOn)}{line.dueNote && <span className="block text-[11px] font-normal text-slate-500">Moved: {line.dueNote}</span>}</span>
  if (line.tentativeOn) return <span className="text-slate-500">Planned around {formatDay(line.tentativeOn)}</span>
  return <span className="text-slate-400">{line.trigger}</span>
}

/** The reminders the customer and Finance get, twice a day from five days before the due date. */
export function Reminders({ line, active }: { line: Line; active: boolean }) {
  if (!active && !line.reminders.count) return null
  return <span className={`inline-flex items-center gap-1 text-[11px] ${active ? 'text-amber-700' : 'text-slate-500'}`}><BellRing size={12}/>{active ? 'Reminding' : 'Reminded'}{line.reminders.count ? ` · ${line.reminders.count} sent` : ''}</span>
}

export function Missing({ items, title = 'Still needed' }: { items: string[]; title?: string }) {
  if (!items.length) return null
  return <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900" role="status"><strong className="block">{title} ({items.length})</strong><ul className="mt-1 list-disc pl-4">{items.map(item => <li key={item}>{item}</li>)}</ul></div>
}
