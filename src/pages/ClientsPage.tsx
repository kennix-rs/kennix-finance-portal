import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LineStatus } from '../components/finance'
import { Badge, Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { formatINR } from '../lib/utils'
import type { ClientRow } from '../types'
import { financeApi } from '../services/api'

const VIEWS: { key: string; label: string; test: (client: ClientRow) => boolean }[] = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'due', label: 'Payment due', test: client => client.summary.due > 0 },
  { key: 'overdue', label: 'Overdue', test: client => client.summary.overdue > 0 },
  { key: 'noc', label: 'NOC signed', test: client => !!client.noc },
]

/** Every client from the initial payment on (Architecture stage 11) to the project's closure. */
export function ClientsPage() {
  const { data, error } = useResource(() => financeApi.state())
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const view = VIEWS.find(item => item.key === params.get('view')) ?? VIEWS[0]
  const rows = useMemo(() => (data?.clients ?? []).filter(view.test).filter(client => {
    const text = `${client.customer.name} ${client.journeyId} ${client.reference} ${client.customer.city}`.toLowerCase()
    return text.includes(search.trim().toLowerCase())
  }), [data, view, search])
  if (error) return <Card className="p-6 text-sm text-red-700" role="alert">{error.message}</Card>
  return <>
    <PageHeader title="Clients" description="Every client from the initial payment on: the contract signed, what is received and what is next."/>
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <div className="flex flex-wrap gap-1.5" role="tablist">{VIEWS.map(item => <button key={item.key} role="tab" aria-selected={item.key === view.key} className={`btn btn-sm ${item.key === view.key ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setParams(item.key === 'all' ? {} : { view: item.key })}>{item.label} · {(data?.clients ?? []).filter(item.test).length}</button>)}</div>
        <label className="relative w-full sm:w-72"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="input pl-9!" placeholder="Search name, journey, city" aria-label="Search clients" value={search} onChange={event => setSearch(event.target.value)}/></label>
      </div>
      {!data ? <p className="p-5 text-sm text-slate-500">Loading…</p> : rows.length === 0 ? <EmptyState title="No clients here" description="Try another view or search."/> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Customer</th><th>Where</th><th className="text-right">Contract value</th><th className="text-right">Received</th><th className="text-right">Outstanding</th><th>Next payment</th></tr></thead>
        <tbody>{rows.map(client => <tr key={client.journeyId}>
          <td><Link to={`/clients/${client.journeyId}`} className="font-semibold text-teal-800 hover:underline">{client.customer.name}</Link><span className="block text-[11px] text-slate-500">{client.reference || client.journeyId} · {client.customer.city}</span></td>
          <td className="max-w-[220px] text-xs">{client.where}{client.closed && <Badge tone="slate" className="ml-1">Closed</Badge>}</td>
          <td className="text-right">{formatINR(client.summary.contractValue)}</td>
          <td className="text-right">{formatINR(client.summary.received)}</td>
          <td className="text-right font-semibold">{formatINR(client.summary.outstanding)}</td>
          <td className="text-xs">{client.next ? <><span className="block">{client.next.title}</span><LineStatus line={client.next}/></> : client.noc ? <Badge tone="green">NOC {client.noc.number}</Badge> : <Badge tone="green">Fully paid</Badge>}</td>
        </tr>)}</tbody>
      </table></div>}
    </Card>
  </>
}
