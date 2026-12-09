import { ArrowLeft, BadgeCheck, CalendarClock, FileCheck2, IndianRupee, Paperclip, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LineDate, LineStatus, Missing, Reminders } from '../components/finance'
import { Badge, Button, Card, Field, Modal, PageHeader } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useResource } from '../hooks/useResource'
import { formatDate, formatDay, formatINR, parseFile, rupees, todayIso } from '../lib/utils'
import { ApiError, financeApi } from '../services/api'
import type { ClientDetail, Line } from '../types'

const REMINDER_DAYS = 5

/** In the reminder window: due or overdue, from five days before the due date (as the backend works it out). */
function reminding(line: Line, today: string) {
  if (line.status !== 'Due' && line.status !== 'Overdue') return false
  const start = new Date(`${line.dueOn}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - REMINDER_DAYS)
  return today >= start.toISOString().slice(0, 10)
}

export function ClientPage() {
  const { journeyId = '' } = useParams()
  const { role } = useAuth()
  const { toast } = useToast()
  const { data, error, setData } = useResource(() => financeApi.client(journeyId), [journeyId])
  const [paying, setPaying] = useState<Line | null>(null)
  const [moving, setMoving] = useState<Line | null>(null)
  const today = todayIso()

  /** Runs an action; the API answers with the updated client. Refusals show the backend's reason. */
  const act = async (work: () => Promise<ClientDetail>, done: string) => {
    try {
      setData(await work())
      toast(done)
      return true
    } catch (caught) {
      const failure = caught instanceof ApiError ? caught : null
      toast(failure?.message ?? 'That didn’t work. Try again.', failure?.missing?.join(' · '), 'error')
      return false
    }
  }

  if (error) return <Card className="p-6 text-sm text-red-700" role="alert">{error.message}</Card>
  if (!data) return <p className="text-sm text-slate-500">Loading…</p>
  const client = data
  const s = client.summary
  return <>
    <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-teal-700"><ArrowLeft size={14}/> Clients</Link>
    <PageHeader eyebrow={`${client.reference || client.journeyId} · ${client.journeyId}`} title={client.customer.name} description={`${client.where} · ${client.customer.city} · ${client.customer.phone} · ${client.customer.email}`}/>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="p-4"><p className="text-xs text-slate-500">Contract value</p><p className="mt-1 text-xl font-bold">{formatINR(s.contractValue)}</p><p className="text-[11px] text-slate-500">{formatINR(s.finalQuotation)} final quotation{s.variations ? ` + ${formatINR(s.variations)} variations` : ''}</p></Card>
      <Card className="p-4"><p className="text-xs text-slate-500">Received</p><p className="mt-1 text-xl font-bold text-green-700">{formatINR(s.received)}</p><p className="text-[11px] text-slate-500">Token included</p></Card>
      <Card className="p-4"><p className="text-xs text-slate-500">Outstanding</p><p className={`mt-1 text-xl font-bold ${s.overdue ? 'text-red-700' : ''}`}>{formatINR(s.outstanding)}</p><p className="text-[11px] text-slate-500">{s.due ? `${s.due} payment${s.due === 1 ? '' : 's'} due${s.overdue ? `, ${s.overdue} overdue` : ''}` : 'Nothing due now'}</p></Card>
      <Card className="p-4"><p className="text-xs text-slate-500">NOC (no dues)</p>{client.noc ? <><p className="mt-1 text-sm font-bold text-green-700">{client.noc.number}</p><p className="text-[11px] text-slate-500">{client.noc.signedBy} · {formatDate(client.noc.signedAt, false)}</p></> : <p className="mt-1 text-sm text-slate-500">Not signed</p>}</Card>
    </div>

    <Card className="mt-5">
      <div className="section-title"><div><h2>Contract</h2><p>What the customer signed: only Finance, the customer and the super admin see these amounts</p></div></div>
      <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2 xl:grid-cols-4">
        <div><dt className="text-xs text-slate-500">Final quotation</dt><dd className="font-semibold">{client.finalQuotation.number || '—'} · {formatINR(client.finalQuotation.amount)}</dd><FileLink value={client.finalQuotation.fileName}/></div>
        <div><dt className="text-xs text-slate-500">Tri-party agreement</dt><dd className="font-semibold">{client.agreement.number || 'Not signed yet'}</dd><FileLink value={client.agreement.fileName}/></div>
        <div><dt className="text-xs text-slate-500">Package</dt><dd className="font-semibold">{client.packageType || '—'}</dd></div>
        <div><dt className="text-xs text-slate-500">Token (with Sales)</dt><dd className="font-semibold">{client.token.amount ? [formatINR(client.token.amount), client.token.reference].filter(Boolean).join(' · ') : '—'}</dd><dd className="text-[11px] text-slate-500">{client.token.paidAt ? formatDate(client.token.paidAt, false) : ''}</dd></div>
      </dl>
    </Card>

    <Card className="mt-5">
      <div className="section-title"><div><h2>Payment schedule</h2><p>20% after the agreement, 75% in construction milestones (raised when the Quality Engineer clears each stage), 5% plus approved variations after the customer accepts. The next stage waits for your confirmation.</p></div></div>
      <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Payment</th><th className="text-right">Amount</th><th className="text-right">Received</th><th className="text-right">Balance</th><th>When</th><th>Status</th><th aria-label="Actions"/></tr></thead>
        <tbody>{client.schedule.map(line => {
          const open = line.status === 'Due' || line.status === 'Overdue'
          return <tr key={line.key}>
            <td><strong className="block text-slate-800">{line.title}</strong>
              {line.payments.map((payment, index) => <span key={index} className="block text-[11px] text-slate-500">{rupees(payment.amount)} · {payment.reference}{payment.paidOn ? ` · ${formatDay(payment.paidOn)}` : ''} · {payment.recordedBy}</span>)}
              <Reminders line={line} active={reminding(line, today)}/>
            </td>
            <td className="text-right">{formatINR(line.amount)}</td>
            <td className="text-right">{line.received ? formatINR(line.received) : '—'}</td>
            <td className="text-right font-semibold">{line.balance ? formatINR(line.balance) : '—'}</td>
            <td className="text-xs"><LineDate line={line}/></td>
            <td><LineStatus line={line}/></td>
            <td>{open && !client.closed && <div className="flex flex-col gap-1.5">
              <Button size="sm" variant="gold" onClick={() => setPaying(line)}><IndianRupee size={14}/> Record payment</Button>
              <Button size="sm" variant="secondary" onClick={() => setMoving(line)}><CalendarClock size={14}/> Due date</Button>
            </div>}</td>
          </tr>
        })}</tbody>
      </table></div>
    </Card>

    {client.changes.length > 0 && <Card className="mt-5">
      <div className="section-title"><div><h2>Changes and variations</h2><p>Approved ones are added to the final settlement</p></div></div>
      <div className="divide-y divide-slate-100">{client.changes.map(change => <div key={change.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
        <span><strong>{change.id}</strong> · {change.type}<span className="block text-xs text-slate-500">{change.description}</span></span>
        <span className="shrink-0 text-right"><strong className="block">{formatINR(change.costImpact)}</strong><Badge tone={change.status === 'Approved' ? 'green' : change.status === 'Rejected' ? 'red' : 'amber'}>{change.status}</Badge></span>
      </div>)}</div>
    </Card>}

    {/* Stage 12A comes after the customer accepts the house, which raises the final settlement. */}
    {client.reconciliation && (client.reconciliation.done || client.schedule.some(line => line.key === 'settlement' && line.raisedAt)) && <Reconciliation client={client} act={act}/>}
    {client.reconciliation?.done && <NocPanel client={client} canSign={role === 'manager' || role === 'admin'} act={act}/>}

    <Card className="mt-5">
      <div className="section-title"><div><h2>Finance activity</h2><p>Every payment, due date, reconciliation and NOC, newest first</p></div></div>
      {client.activities.length === 0 ? <p className="p-5 text-sm text-slate-500">Nothing recorded by Finance yet.</p> : <div className="timeline p-5">{client.activities.map(item => <div key={item.id} className="timeline-item"><strong className="text-xs text-slate-900">{item.type}</strong><p className="mt-0.5 text-xs text-slate-600">{item.description}</p><span className="text-[10px] text-slate-400">{item.actor} · {formatDate(item.createdAt)}</span></div>)}</div>}
    </Card>

    {paying && <PaymentDialog line={paying} onClose={() => setPaying(null)} onSave={input => act(() => financeApi.recordPayment(client.journeyId, paying.key, input), 'Payment recorded')}/>}
    {moving && <DueDateDialog line={moving} onClose={() => setMoving(null)} onSave={(dueOn, note) => act(() => financeApi.setDueDate(client.journeyId, moving.key, dueOn, note), 'Due date changed')}/>}
  </>
}

function FileLink({ value }: { value: string }) {
  const { toast } = useToast()
  if (!value) return null
  const file = parseFile(value)
  if (!file.id) return <dd className="text-[11px] text-slate-500"><Paperclip size={11} className="inline"/> {file.name}</dd>
  const open = async () => {
    try { window.open(await financeApi.fileLink(file.id), '_blank', 'noopener') } catch (caught) { toast(caught instanceof ApiError ? caught.message : 'Couldn’t open the file', undefined, 'error') }
  }
  return <dd><button type="button" className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline" onClick={() => void open()}><Paperclip size={11}/> {file.name}</button></dd>
}

function PaymentDialog({ line, onClose, onSave }: { line: Line; onClose: () => void; onSave: (input: { amount: number; reference: string; paidOn: string }) => Promise<boolean> }) {
  const [amount, setAmount] = useState(String(line.balance))
  const [reference, setReference] = useState('')
  const [paidOn, setPaidOn] = useState(todayIso())
  const [saving, setSaving] = useState(false)
  const value = Number(amount.replace(/[,\s₹]/g, ''))
  const save = async () => { setSaving(true); if (await onSave({ amount: value, reference, paidOn })) onClose(); setSaving(false) }
  return <Modal open onOpenChange={open => !open && onClose()} title={`Record payment: ${line.title}`} description={`${formatINR(line.balance)} still due. Part payments are fine; the stage’s next step opens once it is received in full, and the customer is told what comes next.`}
    footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="gold" disabled={saving} onClick={() => void save()}><IndianRupee size={15}/> Record payment</Button></>}>
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Amount received (₹)" required hint={value > 0 ? rupees(value) : undefined}><input inputMode="numeric" value={amount} onChange={event => setAmount(event.target.value)}/></Field>
      <Field label="Payment reference" required><input value={reference} onChange={event => setReference(event.target.value)} placeholder="UTR or receipt number"/></Field>
      <Field label="Received on" required><input type="date" max={todayIso()} value={paidOn} onChange={event => setPaidOn(event.target.value)}/></Field>
    </div>
  </Modal>
}

function DueDateDialog({ line, onClose, onSave }: { line: Line; onClose: () => void; onSave: (dueOn: string, note: string) => Promise<boolean> }) {
  const [dueOn, setDueOn] = useState(line.dueOn)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => { setSaving(true); if (await onSave(dueOn, note)) onClose(); setSaving(false) }
  return <Modal open onOpenChange={open => !open && onClose()} title={`Due date: ${line.title}`} description="Reminders go to the customer and Finance twice a day from five days before this date until the payment is received."
    footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={saving} onClick={() => void save()}><CalendarClock size={15}/> Save due date</Button></>}>
    <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
      <Field label="Due on" required><input type="date" value={dueOn} onChange={event => setDueOn(event.target.value)}/></Field>
      <Field label="Why it moves" required hint="At least 5 characters, e.g. the customer’s loan disbursement date"><input value={note} onChange={event => setNote(event.target.value)}/></Field>
    </div>
  </Modal>
}

/** Project Management stage 12A, done by Finance: every payment received, the statement filed. */
function Reconciliation({ client, act }: { client: ClientDetail; act: (work: () => Promise<ClientDetail>, done: string) => Promise<boolean> }) {
  const { toast } = useToast()
  const reconciliation = client.reconciliation!
  const [statement, setStatement] = useState('')
  const [notes, setNotes] = useState('')
  const [uploading, setUploading] = useState(false)
  const upload = async (file?: File) => {
    if (!file) return
    setUploading(true)
    try { setStatement(await financeApi.uploadFile(client.journeyId, file)) } catch (caught) { toast(caught instanceof ApiError ? caught.message : 'Upload failed', undefined, 'error') }
    setUploading(false)
  }
  return <Card className="mt-5">
    <div className="section-title"><div><h2>Final Financial Reconciliation (stage 12A)</h2><p>Every payment received in full, every change decided, the statement filed. Project Management then prepares the handover documents.</p></div>{reconciliation.done && <Badge tone="green">Done</Badge>}</div>
    <div className="space-y-3 p-5">
      {reconciliation.done ? <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-slate-500">Completed</dt><dd className="font-semibold">{reconciliation.completedBy} · {formatDate(reconciliation.completedAt, false)}</dd></div>
        <div><dt className="text-xs text-slate-500">Statement</dt><FileLink value={reconciliation.statement}/></div>
        {reconciliation.notes && <div><dt className="text-xs text-slate-500">Notes</dt><dd>{reconciliation.notes}</dd></div>}
      </dl> : <>
        <Missing items={reconciliation.missing} title="Before the reconciliation"/>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Final Financial Reconciliation Statement" required hint={statement ? `Attached: ${parseFile(statement).name}` : 'PDF, Excel or an image, up to 25 MB'}>
            <span className="flex items-center gap-2"><input type="file" aria-label="Final Financial Reconciliation Statement" accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.doc,.docx" disabled={uploading} onChange={event => void upload(event.target.files?.[0])}/>{uploading && <Upload size={14} className="animate-pulse text-slate-400"/>}</span>
          </Field>
          <Field label="Notes"><input value={notes} onChange={event => setNotes(event.target.value)}/></Field>
        </div>
        <Button disabled={uploading} onClick={() => void act(() => financeApi.reconcile(client.journeyId, statement, notes), 'Reconciliation complete')}><FileCheck2 size={15}/> Complete the reconciliation</Button>
      </>}
    </div>
  </Card>
}

/** The project completion and release certificate: nothing is due. Checkpoint 4 (handover readiness) waits for it. */
function NocPanel({ client, canSign, act }: { client: ClientDetail; canSign: boolean; act: (work: () => Promise<ClientDetail>, done: string) => Promise<boolean> }) {
  const [remarks, setRemarks] = useState('')
  return <Card className="mt-5">
    <div className="section-title"><div><h2>NOC: project completion and release certificate</h2><p>Signed by the Finance Manager once nothing is due; the customer gets it by email and Project Management can sign off handover readiness.</p></div>{client.noc && <Badge tone="green">Signed</Badge>}</div>
    <div className="p-5">
      {client.noc ? <p className="text-sm"><strong>{client.noc.number}</strong> · signed by {client.noc.signedBy}, {formatDate(client.noc.signedAt)}{client.noc.remarks ? ` · ${client.noc.remarks}` : ''}</p>
        : canSign ? <div className="flex flex-wrap items-end gap-3">
          <Field label="Remarks"><input value={remarks} onChange={event => setRemarks(event.target.value)} placeholder="No dues"/></Field>
          <Button variant="gold" onClick={() => void act(() => financeApi.signNoc(client.journeyId, remarks), 'NOC signed')}><BadgeCheck size={15}/> Sign the NOC</Button>
        </div>
        : <p className="text-sm text-slate-500">The Finance Manager signs the NOC.</p>}
    </div>
  </Card>
}
