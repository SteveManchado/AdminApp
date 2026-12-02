import { useState } from 'react'
import { Check, X, Info, Paperclip } from 'lucide-react'
import { EvidenceChip } from '../../components/ActivityForm'
import { useApp } from '../../store/AppStore'
import { Avatar, Button, Card, Empty, Field, Modal, PageHeader, StatusBadge, Tabs, Badge } from '../../components/ui'
import { REQ_ICON, REQ_TONE, requestDetail } from '../../components/RequestItem'
import { REQUEST_TYPES, PAYROLL } from '../../data/config'
import { fmtDate, fmtTime, money, cx } from '../../lib/format'

export default function AdminApprovals() {
  const { state, empById, dispatch, toast } = useApp()
  const [status, setStatus] = useState('pendiente')
  const [type, setType] = useState('todos')
  const [sel, setSel] = useState(null)
  const [comment, setComment] = useState('')

  const list = state.requests
    .filter((q) => (status === 'todas' || q.status === status) && (type === 'todos' || q.type === type))
    .sort((a, b) => b.createdAt - a.createdAt)
  const count = (s) => state.requests.filter((q) => q.status === s && (type === 'todos' || q.type === type)).length

  const review = (q, st, c = '') => {
    dispatch({ type: 'request/review', id: q.id, status: st, comment: c })
    toast(`Solicitud ${st} · ${empById[q.empId].name.split(' ')[0]} será notificado(a)`, st === 'aprobada' ? 'success' : 'error')
    setSel(null)
    setComment('')
  }

  const impact = (q) => {
    const e = empById[q.empId]
    if (q.type === 'vacaciones') return `Saldo actual ${e.vacationBalance} días → quedarían ${Math.max(0, e.vacationBalance - q.days)} días.`
    if (q.type === 'licencia') return q.days ? `Descuento en nómina: ${money((e.salary / 30) * q.days)} (${q.days} días no remunerados).` : `Descuento en nómina: ${money((e.salary / PAYROLL.horasMes) * q.hours)} (${q.hours} horas no remuneradas).`
    if (q.type === 'horas_extra') return `Costo estimado: ${money((e.salary / PAYROLL.horasMes) * q.hours * PAYROLL.extra[q.extraType].factor)} (${q.extraType}, x${PAYROLL.extra[q.extraType].factor}).`
    if (q.type === 'prestamo') {
      const cuota = q.amount / q.installments
      const pct = Math.round((cuota / e.salary) * 100)
      const active = state.loans.filter((l) => l.empId === e.id && l.status === 'activo').length
      return `Cuota ${money(cuota)} = ${pct}% del salario. ${active ? `Tiene ${active} préstamo(s) activo(s).` : 'Sin préstamos activos.'}`
    }
    return 'Sin impacto en nómina.'
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Aprobaciones" subtitle="Gestiona vacaciones, permisos, licencias, horas extra y préstamos." />
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs value={status} onChange={setStatus} tabs={[{ value: 'pendiente', label: 'Pendientes', count: count('pendiente') }, { value: 'aprobada', label: 'Aprobadas', count: count('aprobada') }, { value: 'rechazada', label: 'Rechazadas', count: count('rechazada') }, { value: 'todas', label: 'Histórico' }]} />
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[['todos', 'Todos'], ...Object.entries(REQUEST_TYPES).map(([k, v]) => [k, v.label])].map(([k, l]) => (
            <button key={k} onClick={() => setType(k)} className={cx('whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition', type === k ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300')}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && <Card><Empty title="Bandeja vacía" text="No hay solicitudes con estos filtros." /></Card>}
      <div className="grid gap-3 xl:grid-cols-2">
        {list.slice(0, 60).map((q) => {
          const e = empById[q.empId]
          const Icon = REQ_ICON[q.type]
          return (
            <Card key={q.id} className="p-4">
              <div className="flex items-start gap-3">
                <Avatar emp={e} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="truncate text-sm font-bold">{e.name}</p>
                    <StatusBadge status={q.status} />
                  </div>
                  <p className="truncate text-xs text-slate-500">{e.position} · {e.area}</p>
                </div>
                <span className="hidden text-[11px] text-slate-400 sm:block">{fmtDate(new Date(q.createdAt), { day: 'numeric', month: 'short' })}</span>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', REQ_TONE[q.type])}><Icon size={17} /></span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">{REQUEST_TYPES[q.type].label}{q.evidence?.length > 0 && <Badge tone="brand"><Paperclip size={10} /> {q.evidence.length} soporte{q.evidence.length > 1 ? "s" : ""}</Badge>}</p>
                  <p className="truncate text-xs text-slate-500">{requestDetail(q)} · “{q.reason}”</p>
                </div>
              </div>
              {q.status === 'pendiente' ? (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="ghost" icon={Info} onClick={() => setSel(q)} className="flex-1 sm:flex-none">Detalle</Button>
                  <Button size="sm" variant="secondary" icon={X} onClick={() => setSel({ ...q, rejecting: true })} className="flex-1 text-rose-600! sm:ml-auto sm:flex-none">Rechazar</Button>
                  <Button size="sm" variant="success" icon={Check} onClick={() => review(q, 'aprobada')} className="flex-1 sm:flex-none">Aprobar</Button>
                </div>
              ) : (
                q.reviewedAt && <p className="mt-2 text-[11px] text-slate-400">Revisado por {q.reviewedBy} · {fmtDate(new Date(q.reviewedAt))}</p>
              )}
            </Card>
          )
        })}
      </div>

      <Modal
        open={!!sel}
        onClose={() => setSel(null)}
        title={sel ? `${sel.rejecting ? 'Rechazar' : 'Revisar'} ${REQUEST_TYPES[sel.type].label.toLowerCase()}` : ''}
        subtitle={sel ? `${empById[sel.empId].name} · radicado ${sel.id}` : ''}
        footer={sel && (
          <>
            <Button variant="secondary" icon={X} className="text-rose-600!" onClick={() => review(sel, 'rechazada', comment)}>Rechazar</Button>
            {!sel.rejecting && <Button variant="success" icon={Check} onClick={() => review(sel, 'aprobada', comment)}>Aprobar</Button>}
          </>
        )}
      >
        {sel && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Detalle</p><p className="font-semibold">{requestDetail(sel)}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Enviada</p><p className="font-semibold">{fmtDate(new Date(sel.createdAt))} · {fmtTime(sel.createdAt)}</p></div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-xs"><p className="text-slate-500">Motivo</p><p className="font-semibold">{sel.reason}</p></div>
            <div><p className="label">Soportes</p>{sel.evidence?.length ? <div className="flex flex-wrap gap-1.5">{sel.evidence.map((f, i) => <EvidenceChip key={i} file={f} />)}</div> : <p className="text-xs text-slate-400">El colaborador no adjuntó soportes.</p>}</div>
            <div className="flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-800"><Info size={16} className="shrink-0" /> {impact(sel)}</div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge>{empById[sel.empId].shift === 'ADM' ? 'Administrativo' : `Turno ${empById[sel.empId].shift}`}</Badge>
              <Badge>Salario {money(empById[sel.empId].salary)}</Badge>
            </div>
            <Field label="Comentario para el colaborador (opcional)">
              <textarea rows={3} className="input resize-none" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ej.: Aprobado, coordina el reemplazo con tu supervisor." />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
