import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../contexts/AuthContext'
import { ToastProvider } from '../contexts/ToastContext'
import { aakash, fakeApi, harjit, ishaan, ritika, vivaan } from './fakeApi'

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><ToastProvider><App/></ToastProvider></AuthProvider></MemoryRouter>)
}

afterEach(() => vi.unstubAllGlobals())

describe('Finance portal', () => {
  it('offers no preview accounts and signs the Finance Manager in', async () => {
    fakeApi({}, { signedIn: false })
    renderAt('/clients')
    expect(await screen.findByRole('heading', { name: 'Finance sign-in' })).toBeInTheDocument()
    expect(screen.queryByText(/Preview accounts|Rohini Iyer|Preview@123/)).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Work email/), { target: { value: 'rohini.iyer@kennix.in' } })
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Preview@123' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/ }))
    expect(await screen.findByRole('heading', { name: 'Clients' })).toBeInTheDocument()
    expect(await screen.findByText('Ritika Jain')).toBeInTheDocument()
  })

  it('refuses someone outside Finance, but lets the super admin in', async () => {
    fakeApi({}, { signedIn: false, session: ishaan })
    const { unmount } = renderAt('/login')
    fireEvent.change(await screen.findByLabelText(/Work email/), { target: { value: 'ishaan.bhatia@kennix.in' } })
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Preview@123' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This portal is for the KENNIX Finance team')
    unmount()
    fakeApi({}, { session: vivaan })
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Payments due' })).toBeInTheDocument()
    expect(screen.getAllByText('Super admin').length).toBeGreaterThan(0)
  })

  it('lists what is due, oldest first, with the reminders going out', async () => {
    fakeApi({})
    renderAt('/')
    const table = (await screen.findByRole('heading', { name: 'To collect' })).closest('.card') as HTMLElement
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Harjit Walia')
    expect(rows[0]).toHaveTextContent('₹14.5 L')
    expect(rows[0]).toHaveTextContent('Overdue')
    expect(rows[1]).toHaveTextContent('Due by 17 Nov 2026')
    expect(within(rows[1]).getByText(/Reminding · 3 sent/)).toBeInTheDocument()
  })

  it('records a payment against the milestone and shows the backend’s reason when it is refused', async () => {
    const calls = fakeApi({
      'GET /finance/clients/KX-2025-000409/': () => ({ body: ritika }),
      'POST /finance/clients/KX-2025-000409/payments/waterproofing/': body => (body as { reference: string }).reference
        ? { body: { ...ritika, schedule: ritika.schedule.map(row => row.key === 'waterproofing' ? { ...row, status: 'Paid', received: row.amount, balance: 0, paid: true } : row) } }
        : { status: 400, body: { message: 'Enter the payment reference (UTR or receipt number)' } },
    })
    renderAt('/clients/KX-2025-000409')
    expect(await screen.findByRole('heading', { name: 'Ritika Jain' })).toBeInTheDocument()
    expect(screen.getByText('FQ-000409 · ₹2.16 Cr')).toBeInTheDocument()
    const row = screen.getByText('Waterproofing milestone (5%)').closest('tr')!
    fireEvent.click(within(row).getByRole('button', { name: /Record payment/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText(/Amount received/)).toHaveValue('1080000')
    fireEvent.click(within(dialog).getByRole('button', { name: /Record payment/ }))
    expect(await screen.findByText('Enter the payment reference (UTR or receipt number)')).toBeInTheDocument()
    fireEvent.change(within(dialog).getByLabelText(/Payment reference/), { target: { value: 'UTR-409' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /Record payment/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls.filter(call => call.method === 'POST').at(-1)).toMatchObject({ path: '/finance/clients/KX-2025-000409/payments/waterproofing/', body: { amount: 10_80_000, reference: 'UTR-409' } })
    expect(screen.getByText('Waterproofing milestone (5%)').closest('tr')!.querySelector('.badge')).toHaveTextContent('Paid')
  })

  it('moves a due date with a reason', async () => {
    const calls = fakeApi({
      'GET /finance/clients/KX-2025-000409/': () => ({ body: ritika }),
      'POST /finance/clients/KX-2025-000409/payments/waterproofing/due-date/': () => ({ body: ritika }),
    })
    renderAt('/clients/KX-2025-000409')
    const row = (await screen.findByText('Waterproofing milestone (5%)')).closest('tr')!
    fireEvent.click(within(row).getByRole('button', { name: /Due date/ }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/Due on/), { target: { value: '2026-11-25' } })
    fireEvent.change(within(dialog).getByLabelText(/Why it moves/), { target: { value: 'Loan disbursement on 24 Nov' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /Save due date/ }))
    await waitFor(() => expect(calls.at(-1)).toMatchObject({ method: 'POST', body: { dueOn: '2026-11-25', note: 'Loan disbursement on 24 Nov' } }))
  })

  it('shows what the reconciliation waits for; only the Finance Manager signs the NOC', async () => {
    fakeApi({ 'GET /finance/clients/KX-2025-000342/': () => ({ body: harjit }) })
    const { unmount } = renderAt('/clients/KX-2025-000342')
    expect(await screen.findByRole('heading', { name: 'Final Financial Reconciliation (stage 12A)' })).toBeInTheDocument()
    expect(screen.getByText('Final settlement (5% and approved additional work): received in full')).toBeInTheDocument()
    expect(screen.getByText('VO-001')).toBeInTheDocument()
    unmount()
    const done = { ...harjit, reconciliation: { ...harjit.reconciliation!, done: true, completedAt: '2026-11-16T06:00:00Z', completedBy: 'Aakash Verma', statement: 'Reconciliation.pdf', missing: [] } }
    fakeApi({ 'GET /finance/clients/KX-2025-000342/': () => ({ body: done }) }, { session: aakash })
    const executive = renderAt('/clients/KX-2025-000342')
    expect(await screen.findByText('The Finance Manager signs the NOC.')).toBeInTheDocument()
    executive.unmount()
    const calls = fakeApi({
      'GET /finance/clients/KX-2025-000342/': () => ({ body: done }),
      'POST /finance/clients/KX-2025-000342/noc/': () => ({ body: { ...done, noc: { number: 'KX-NOC-2025-000342', signedBy: 'Rohini Iyer', signedAt: '2026-11-16T07:00:00Z', remarks: 'No dues' } } }),
    })
    renderAt('/clients/KX-2025-000342')
    fireEvent.click(await screen.findByRole('button', { name: /Sign the NOC/ }))
    expect(await screen.findAllByText('KX-NOC-2025-000342')).not.toHaveLength(0)
    expect(calls.at(-1)).toMatchObject({ method: 'POST', path: '/finance/clients/KX-2025-000342/noc/' })
  })
})

describe('Finance portal, mid-construction', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('keeps the reconciliation out of the way until the customer accepts the house', async () => {
    fakeApi({ 'GET /finance/clients/KX-2025-000409/': () => ({ body: { ...ritika, reconciliation: { done: false, completedAt: '', completedBy: '', statement: '', notes: '', missing: ['The customer’s acceptance (Project Management stage 11)'] } } }) })
    renderAt('/clients/KX-2025-000409')
    expect(await screen.findByRole('heading', { name: 'Payment schedule' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Final Financial Reconciliation/ })).not.toBeInTheDocument()
  })
})
