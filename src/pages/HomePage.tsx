import { AlertTriangle, BellRing, CalendarClock, ChevronRight, IndianRupee, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LineDate, LineStatus, Reminders } from '../components/finance'
import { Card, EmptyState, PageHeader, StatCard } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useResource } from '../hooks/useResource'
import { formatDay, formatINR } from '../lib/utils'
import { financeApi } from '../services/api'

/** Finance's desk: every payment that is due or overdue, oldest due date first, and the reminders going out. */
export function HomePage() {
  const { session } = useAuth()
  const { data, error, loading } = useResource(() => financeApi.state())
  if (!session) return null
  if (error) return <Card className="p-6 text-sm text-red-700" role="alert">{error.message}</Card>
  if (loading && !data) return <p className="text-sm text-slate-500">Loading payments…</p>
  if (!data) return null
  const overdue = data.queue.filter(item => item.line.status === 'Overdue')
  const reminding = data.queue.filter(item => item.reminder)
  const toCollect = data.queue.reduce((total, item) => total + item.line.balance, 0)
  const received = data.clients.reduce((total, client) => total + client.summary.received, 0)
  return <>
    <PageHeader eyebrow={`Good day, ${session.user.name.split(' ')[0]}`} title="Payments due" description={`${data.clients.length} clients from the initial payment on · ${formatDay(data.today)}`}/>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Due now" value={data.queue.length} detail={`${formatINR(toCollect)} to collect`} icon={<Wallet size={20}/>} tone="gold"/>
      <StatCard label="Overdue" value={overdue.length} detail={overdue.length ? 'Past their due date' : 'Nothing overdue'} icon={<AlertTriangle size={20}/>} tone="red"/>
      <StatCard label="Reminders going out" value={reminding.length} detail="Twice a day from 5 days before" icon={<BellRing size={20}/>} tone="navy"/>
      <StatCard label="Received so far" value={formatINR(received)} detail="All clients, token included" icon={<IndianRupee size={20}/>} tone="teal"/>
    </div>
    <Card className="mt-5">
      <div className="section-title"><div><h2>To collect</h2><p>Raised when the agreement is signed, a stage is cleared or the customer accepts the house; due 7 days later unless you move it</p></div></div>
      {data.queue.length === 0 ? <EmptyState title="Nothing due" description="Every raised payment is received."/> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Customer</th><th>Payment</th><th className="text-right">Still due</th><th>When</th><th>Status</th><th aria-label="Open"/></tr></thead>
        <tbody>{data.queue.map(item => <tr key={`${item.journeyId}-${item.line.key}`}>
          <td><strong className="block text-slate-800">{item.customer}</strong><span className="text-[11px] text-slate-500">{item.journeyId}</span></td>
          <td>{item.line.title}<span className="block"><Reminders line={item.line} active={item.reminder}/></span></td>
          <td className="text-right font-semibold">{formatINR(item.line.balance)}</td>
          <td className="text-xs"><LineDate line={item.line}/></td>
          <td><LineStatus line={item.line}/></td>
          <td><Link className="inline-flex items-center gap-1 text-xs font-bold text-teal-700" to={`/clients/${item.journeyId}`}>Open <ChevronRight size={14}/></Link></td>
        </tr>)}</tbody>
      </table></div>}
    </Card>
    <Card className="mt-5">
      <div className="section-title"><div><h2>Coming up</h2><p>The next payment of each client that isn’t due yet</p></div><Link to="/clients" className="text-xs font-bold text-teal-700">All clients</Link></div>
      <div className="divide-y divide-slate-100">{data.clients.filter(client => client.next && client.next.status === 'Upcoming' && !client.closed).slice(0, 8).map(client => <Link key={client.journeyId} to={`/clients/${client.journeyId}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
        <span className="min-w-0"><strong className="block truncate text-sm text-slate-800">{client.customer.name}</strong><span className="block truncate text-xs text-slate-500">{client.next!.title} · {client.where}</span></span>
        <span className="shrink-0 text-right text-xs"><strong className="block">{formatINR(client.next!.amount)}</strong><CalendarClock size={12} className="inline"/> <LineDate line={client.next!}/></span>
      </Link>)}</div>
    </Card>
  </>
}
