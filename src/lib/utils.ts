import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export function formatDate(value?: string | null, includeTime = true) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
    ...(includeTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(new Date(value))
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value))
}

/** "3 days ago", "just now", "never". */
export function relative(value?: string | null, now = Date.now()) {
  if (!value) return 'Never'
  const minutes = Math.round((now - new Date(value).getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(value, false)
}

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)

/** Indian rupees in lakh and crore: ₹1.29 Cr, ₹25.8 L, ₹9,500. */
export function formatINR(amount: number) {
  const trim = (value: number) => String(Number(value.toFixed(2)))
  if (amount >= 1e7) return `₹${trim(amount / 1e7)} Cr`
  if (amount >= 1e5) return `₹${trim(amount / 1e5)} L`
  return `₹${new Intl.NumberFormat('en-IN').format(amount)}`
}

/** Today in India, as YYYY-MM-DD (the date inputs' value). */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now)
}

/** A day (YYYY-MM-DD) for people: 17 Nov 2026. */
export function formatDay(value?: string | null) {
  if (!value) return '—'
  return formatDate(`${value.slice(0, 10)}T12:00:00+05:30`, false)
}

/** Full rupees for amounts Finance records: ₹24,20,000. */
export const rupees = (amount: number) => `₹${new Intl.NumberFormat('en-IN').format(Math.round(amount))}`

export const STATUS_TONE: Record<string, string> = { Paid: 'green', Upcoming: 'slate', Due: 'amber', Overdue: 'red' }

/** A stored file reference `kxf:<id>:<name>` → its id and name (an older plain name has no id). */
export function parseFile(ref: string): { id: string; name: string } {
  const match = /^kxf:([0-9a-f-]{36}):(.*)$/i.exec(ref)
  return match ? { id: match[1], name: match[2] } : { id: '', name: ref }
}
