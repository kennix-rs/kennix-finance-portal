/**
 * The shapes of kennix-backend `/api/v1/finance/` (plain JSON, see `kennix/finance/selectors.py`).
 * Only Finance and the super admin see these amounts (CRM corrections 2, item 19).
 */

export interface EnumValue { code: string; label: string }

export interface Membership {
  id: string
  department: EnumValue
  role: EnumValue
  title: string
  teamName: string
  manager: { membershipId: string; userId: string; name: string } | null
  capabilities: string[]
}

export interface SessionUser {
  user: { id: string; email: string; name: string; initials: string; phone: string }
  memberships: Membership[]
}

/** Who is signed in, for this portal: the Finance Manager, a Finance Executive or the super admin. */
export type FinanceRole = 'manager' | 'executive' | 'admin'

export type LineStatus = 'Paid' | 'Upcoming' | 'Due' | 'Overdue'
export type LineKey = 'initial' | 'foundation' | 'plinth' | 'structure' | 'masonry' | 'mep' | 'waterproofing' | 'plastering' | 'flooring' | 'finishing' | 'settlement'

export interface PaymentEntry { amount: number; reference: string; paidOn: string; recordedBy: string }

/** One payment in the schedule: the 20% initial payment, a construction milestone or the final settlement. */
export interface Line {
  key: LineKey
  title: string
  percent: number
  amount: number
  received: number
  balance: number
  paid: boolean
  status: LineStatus
  /** When the payment was raised (the agreement signed, the stage cleared, the acceptance). */
  raisedAt: string
  /** Seven days after it was raised, unless Finance moved it. */
  dueOn: string
  dueNote: string
  /** The planned date of a milestone not raised yet (the baseline schedule's finish + 7 days). */
  tentativeOn: string
  trigger: string
  payments: PaymentEntry[]
  reminders: { count: number; lastAt: string }
  /** The final settlement only: approved variations included in it. */
  variations?: number
}

export interface Summary {
  finalQuotation: number
  variations: number
  contractValue: number
  received: number
  outstanding: number
  overdue: number
  due: number
}

export interface Noc { number: string; signedBy: string; signedAt: string; remarks: string }

export interface ClientRow {
  journeyId: string
  reference: string
  customer: { name: string; phone: string; email: string; city: string }
  where: string
  summary: Summary
  next: Line | null
  noc: Noc | null
  closed: boolean
}

export interface QueueItem { journeyId: string; customer: string; line: Line; reminder: boolean }

export interface FinanceMember { id: string; name: string; email: string; role: 'manager' | 'executive'; title: string; initials: string }

export interface FinanceState {
  clients: ClientRow[]
  queue: QueueItem[]
  users: FinanceMember[]
  today: string
}

export interface ClientDetail extends ClientRow {
  packageType: string
  finalQuotation: { number: string; amount: number; fileName: string }
  agreement: { number: string; fileName: string }
  token: { amount: number; reference: string; paidAt: string }
  schedule: Line[]
  changes: { id: string; type: string; description: string; costImpact: number; status: string }[]
  /** Project Management stage 12A, completed by Finance; null before the project reaches Project Management. */
  reconciliation: { done: boolean; completedAt: string; completedBy: string; statement: string; notes: string; missing: string[] } | null
  activities: { id: string; type: string; description: string; actor: string; createdAt: string }[]
}

export interface PaymentInput { amount: number; reference: string; paidOn: string }
