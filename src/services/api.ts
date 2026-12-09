/**
 * The Finance portal's only door to data: kennix-backend `/api/v1/finance/` with JWT sign-in.
 * Tokens live in localStorage; an expired access token is refreshed once, then the request is
 * retried. Finance team members and the super admin get in (CRM corrections 2, item 19).
 */
import type { ClientDetail, FinanceRole, FinanceState, PaymentInput, SessionUser } from '../types'

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8000/api/v1'
const TOKEN_KEY = 'kennix.finance.tokens.v1'
/** The demo Finance sign-ins, offered on the login page only in local dev (`npm run dev`). A deployed
 *  build never shows them (nor contains the password) unless VITE_PREVIEW_LOGINS=true. */
const SHOW_PREVIEW = import.meta.env.VITE_PREVIEW_LOGINS ? import.meta.env.VITE_PREVIEW_LOGINS === 'true' : import.meta.env.DEV
export const PREVIEW_LOGINS = SHOW_PREVIEW ? {
  password: 'Preview@123',
  accounts: [
    { key: 'rohini', name: 'Rohini Iyer', detail: 'Finance Manager', email: 'rohini.iyer@kennix.in' },
    { key: 'aakash', name: 'Aakash Verma', detail: 'Finance Executive', email: 'aakash.verma@kennix.in' },
  ],
} : null

interface Tokens { access: string; refresh: string }

export class ApiError extends Error {
  code: string
  status: number
  missing?: string[]
  constructor(message: string, code: string, status: number, missing?: string[]) {
    super(message)
    this.code = code
    this.status = status
    this.missing = missing
  }
}

function readTokens(): Tokens | null {
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null') as Tokens | null } catch { return null }
}
function writeTokens(tokens: Tokens | null) {
  try { if (tokens) localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens)); else localStorage.removeItem(TOKEN_KEY) } catch { /* private mode */ }
}

/** Finance Manager (the Manager role), Finance Executive (any other Finance role) or the super admin. */
export function financeRole(session: Pick<SessionUser, 'memberships'>): FinanceRole | null {
  const finance = session.memberships.find(membership => membership.department.code === 'finance')
  if (finance) return finance.role.code === 'manager' ? 'manager' : 'executive'
  return session.memberships.some(membership => membership.capabilities.includes('manage_accounts')) ? 'admin' : null
}

async function errorFrom(response: Response) {
  let body: { message?: string; detail?: string; code?: string; missing?: string[] } = {}
  try { body = await response.json() } catch { /* not JSON */ }
  const message = body.message || body.detail || (response.status >= 500 ? 'The server had a problem. Try again in a minute.' : `Request failed (${response.status})`)
  return new ApiError(message, body.code ?? String(response.status), response.status, body.missing)
}

let refreshing: Promise<boolean> | null = null
async function refreshAccess(): Promise<boolean> {
  const tokens = readTokens()
  if (!tokens) return false
  refreshing ??= fetch(`${API_URL}/auth/token/refresh/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: tokens.refresh }),
  }).then(async response => {
    if (!response.ok) { writeTokens(null); return false }
    const body = await response.json() as { access: string; refresh?: string }
    writeTokens({ access: body.access, refresh: body.refresh ?? tokens.refresh })
    return true
  }).catch(() => false).finally(() => { refreshing = null })
  return refreshing
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const tokens = readTokens()
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(tokens ? { Authorization: `Bearer ${tokens.access}` } : {}), ...init.headers },
    })
  } catch {
    throw new ApiError(`Can't reach the KENNIX API at ${API_URL}. Check your connection.`, 'network', 0)
  }
  if (response.status === 401 && retry && tokens && (await refreshAccess())) return request<T>(path, init, false)
  if (!response.ok) throw await errorFrom(response)
  return (response.status === 204 ? undefined : await response.json()) as T
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })
const client = (journeyId: string, rest = '') => `/finance/clients/${encodeURIComponent(journeyId)}/${rest}`

export const financeApi = {
  hasSession: () => readTokens() !== null,

  async login(email: string, password: string): Promise<SessionUser> {
    const body = await request<SessionUser & Tokens>('/auth/token/', post({ email: email.trim().toLowerCase(), password }), false)
    if (!financeRole(body)) throw new ApiError('This portal is for the KENNIX Finance team. Use your team’s portal instead.', 'not_finance', 403)
    writeTokens({ access: body.access, refresh: body.refresh })
    return { user: body.user, memberships: body.memberships }
  },

  async me(): Promise<SessionUser> {
    const session = await request<SessionUser>('/auth/me/')
    if (!financeRole(session)) { writeTokens(null); throw new ApiError('This account is no longer in the Finance team.', 'not_finance', 403) }
    return session
  },

  async logout() {
    const tokens = readTokens()
    writeTokens(null)
    if (tokens) await fetch(`${API_URL}/auth/logout/`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.access}` }, body: JSON.stringify({ refresh: tokens.refresh }) }).catch(() => undefined)
  },

  state: () => request<FinanceState>('/finance/state/'),
  client: (journeyId: string) => request<ClientDetail>(client(journeyId)),
  recordPayment: (journeyId: string, key: string, input: PaymentInput) => request<ClientDetail>(client(journeyId, `payments/${key}/`), post(input)),
  setDueDate: (journeyId: string, key: string, dueOn: string, note: string) => request<ClientDetail>(client(journeyId, `payments/${key}/due-date/`), post({ dueOn, note })),
  reconcile: (journeyId: string, statement: string, notes: string) => request<ClientDetail>(client(journeyId, 'reconciliation/'), post({ statement, notes })),
  signNoc: (journeyId: string, remarks: string) => request<ClientDetail>(client(journeyId, 'noc/'), post({ remarks })),

  /** Uploads a project file (private, in S3 on staging); answers its reference `kxf:<id>:<name>`. */
  async uploadFile(journeyId: string, file: File): Promise<string> {
    const form = new FormData()
    form.append('journeyId', journeyId)
    form.append('file', file)
    return (await request<{ ref: string }>('/files/', { method: 'POST', body: form })).ref
  },
  /** A link that opens the file for five minutes. */
  fileLink: async (fileId: string) => (await request<{ url: string }>(`/files/${encodeURIComponent(fileId)}/link/`)).url,
}
