import { afterEach, describe, expect, it, vi } from 'vitest'
import { financeApi, financeRole } from '../services/api'
import { aakash, fakeApi, ishaan, rohini, vivaan } from './fakeApi'

afterEach(() => vi.unstubAllGlobals())

describe('Finance API client', () => {
  it('lets the Finance team and the super admin in, nobody else', () => {
    expect(financeRole(rohini)).toBe('manager')
    expect(financeRole(aakash)).toBe('executive')
    expect(financeRole(vivaan)).toBe('admin')
    expect(financeRole(ishaan)).toBeNull()
  })

  it('refreshes an expired access token once, then retries', async () => {
    let first = true
    const calls = fakeApi({
      'GET /finance/state/': () => {
        if (first) { first = false; return { status: 401, body: { detail: 'expired' } } }
        return { body: { clients: [], queue: [], users: [], today: '2026-11-16' } }
      },
      'POST /auth/token/refresh/': () => ({ body: { access: 'a2', refresh: 'r2' } }),
    })
    await expect(financeApi.state()).resolves.toMatchObject({ today: '2026-11-16' })
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual(['GET /finance/state/', 'POST /auth/token/refresh/', 'GET /finance/state/'])
    expect(JSON.parse(localStorage.getItem('kennix.finance.tokens.v1')!)).toEqual({ access: 'a2', refresh: 'r2' })
  })

  it('carries the backend’s reason and the missing list on a refusal', async () => {
    fakeApi({ 'POST /finance/clients/KX-2025-000342/reconciliation/': () => ({ status: 400, body: { code: 'reconciliation_incomplete', message: 'The reconciliation needs a few more things', missing: ['Final Financial Reconciliation Statement'] } }) })
    await expect(financeApi.reconcile('KX-2025-000342', '', '')).rejects.toMatchObject({ status: 400, message: 'The reconciliation needs a few more things', missing: ['Final Financial Reconciliation Statement'] })
  })

  it('uploads the statement as multipart form data', async () => {
    const calls = fakeApi({ 'POST /files/': () => ({ status: 201, body: { ref: 'kxf:0b6e1c2a-1111-4222-8333-944455556666:Statement.pdf' } }) })
    const ref = await financeApi.uploadFile('KX-2025-000342', new File(['x'], 'Statement.pdf', { type: 'application/pdf' }))
    expect(ref).toBe('kxf:0b6e1c2a-1111-4222-8333-944455556666:Statement.pdf')
    expect(calls[0].body).toBeInstanceOf(FormData)
  })
})
