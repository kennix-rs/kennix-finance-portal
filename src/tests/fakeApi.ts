import { vi } from 'vitest'
import type { ClientDetail, FinanceState, Line, SessionUser } from '../types'

type Handler = (body: unknown, url: URL) => { status?: number; body?: unknown }

const membership = (department: string, role: string, title: string, capabilities: string[] = []) => ({
  id: `m-${role}`, department: { code: department, label: department }, role: { code: role, label: role }, title, teamName: '', manager: null, capabilities,
})

export const rohini: SessionUser = { user: { id: 'u-rohini', email: 'rohini.iyer@kennix.in', name: 'Rohini Iyer', initials: 'RI', phone: '' }, memberships: [membership('finance', 'manager', 'Finance Manager')] }
export const aakash: SessionUser = { user: { id: 'u-aakash', email: 'aakash.verma@kennix.in', name: 'Aakash Verma', initials: 'AV', phone: '' }, memberships: [membership('finance', 'executive', 'Finance Executive')] }
export const vivaan: SessionUser = { user: { id: 'u-vivaan', email: 'vivaan.mehra@kennix.in', name: 'Vivaan Mehra', initials: 'VM', phone: '' }, memberships: [membership('management', 'admin', 'Super Admin', ['manage_accounts'])] }
export const ishaan: SessionUser = { user: { id: 'u-ishaan', email: 'ishaan.bhatia@kennix.in', name: 'Ishaan Bhatia', initials: 'IB', phone: '' }, memberships: [membership('sales', 'executive', 'Sales Executive')] }

const line = (over: Partial<Line> & Pick<Line, 'key' | 'title' | 'percent' | 'amount'>): Line => ({
  received: 0, balance: over.amount, paid: false, status: 'Upcoming', raisedAt: '', dueOn: '', dueNote: '', tentativeOn: '', trigger: '', payments: [], reminders: { count: 0, lastAt: '' }, ...over,
})

/** Ritika Jain (409): waterproofing cleared, its 5% due on 17 Nov and reminders going out. */
export const waterproofing = line({ key: 'waterproofing', title: 'Waterproofing milestone (5%)', percent: 5, amount: 10_80_000, status: 'Due', raisedAt: '2026-11-10T06:00:00Z', dueOn: '2026-11-17', reminders: { count: 3, lastAt: '2026-11-16T04:30:00Z' } })
export const settlement = line({ key: 'settlement', title: 'Final settlement (5% and approved additional work)', percent: 5, amount: 14_50_000, status: 'Overdue', raisedAt: '2026-11-06T06:00:00Z', dueOn: '2026-11-13' })

const summary = { finalQuotation: 2_16_00_000, variations: 0, contractValue: 2_16_00_000, received: 1_51_20_000, outstanding: 64_80_000, overdue: 0, due: 1 }

export const ritika: ClientDetail = {
  journeyId: 'KX-2025-000409', reference: 'KX-PR-2025-000409', customer: { name: 'Ritika Jain', phone: '+91 98765 00409', email: 'ritika.jain@example.com', city: 'Mohali' },
  where: 'Waterproofing Work In Progress', summary, next: waterproofing, noc: null, closed: false,
  packageType: 'Standard', finalQuotation: { number: 'FQ-000409', amount: 2_16_00_000, fileName: 'FQ-000409.pdf' }, agreement: { number: 'TPA-000409', fileName: '' },
  token: { amount: 2_00_000, reference: 'TKN-409', paidAt: '2025-08-01T06:00:00Z' },
  schedule: [
    line({ key: 'initial', title: 'Initial payment (20%, token included)', percent: 20, amount: 43_20_000, received: 43_20_000, balance: 0, paid: true, status: 'Paid', payments: [{ amount: 2_00_000, reference: 'TKN-409', paidOn: '2025-08-01', recordedBy: 'Sales (token)' }, { amount: 41_20_000, reference: 'Initial payment', paidOn: '2025-09-10', recordedBy: 'Finance' }] }),
    waterproofing,
    line({ key: 'plastering', title: 'Plastering milestone (5%)', percent: 5, amount: 10_80_000, tentativeOn: '2026-12-20', trigger: 'When the Quality Engineer clears Plastering' }),
  ],
  changes: [], reconciliation: null, activities: [],
}

/** Harjit Walia (342): accepted the house; the final settlement is overdue and 12A waits for it. */
export const harjit: ClientDetail = {
  ...ritika, journeyId: 'KX-2025-000342', reference: 'KX-PR-2025-000342', customer: { name: 'Harjit Walia', phone: '+91 98765 00342', email: 'harjit.walia@example.com', city: 'Zirakpur' },
  where: 'Customer Acceptance Received', summary: { ...summary, variations: 3_50_000, overdue: 1 }, next: settlement, schedule: [settlement],
  changes: [{ id: 'VO-001', type: 'Additional work / variation order', description: 'Solar water heater and a rooftop pergola.', costImpact: 3_50_000, status: 'Approved' }],
  reconciliation: { done: false, completedAt: '', completedBy: '', statement: '', notes: '', missing: ['Final settlement (5% and approved additional work): received in full'] },
}

export const financeState: FinanceState = {
  clients: [ritika, harjit],
  queue: [{ journeyId: harjit.journeyId, customer: 'Harjit Walia', line: settlement, reminder: true }, { journeyId: ritika.journeyId, customer: 'Ritika Jain', line: waterproofing, reminder: true }],
  users: [], today: '2026-11-16',
}

/** Replaces fetch with routes keyed "METHOD /path" (path after /api/v1). Returns the calls made. */
export function fakeApi(routes: Record<string, Handler>, { signedIn = true, session = rohini }: { signedIn?: boolean; session?: SessionUser } = {}) {
  localStorage.clear()
  if (signedIn) localStorage.setItem('kennix.finance.tokens.v1', JSON.stringify({ access: 'a', refresh: 'r' }))
  const calls: { method: string; path: string; body: unknown }[] = []
  const all: Record<string, Handler> = {
    'GET /auth/me/': () => ({ body: session }),
    'POST /auth/token/': () => ({ body: { ...session, access: 'a', refresh: 'r' } }),
    'GET /finance/state/': () => ({ body: financeState }),
    ...routes,
  }
  vi.stubGlobal('fetch', vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input)
    const method = init.method ?? 'GET'
    const path = url.pathname.replace(/^\/api\/v1/, '')
    const body = init.body && !(init.body instanceof FormData) ? JSON.parse(String(init.body)) : init.body
    calls.push({ method, path, body })
    const handler = all[`${method} ${path}`]
    const result = handler ? handler(body, url) : { status: 404, body: { message: `No fake for ${method} ${path}` } }
    return new Response(JSON.stringify(result.body ?? {}), { status: result.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  }))
  return calls
}
