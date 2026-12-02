import { useState } from 'react'
import { Plus, HandCoins, Trash2 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import RequestForm from '../../components/RequestForm'
import RequestItem, { requestDetail } from '../../components/RequestItem'
import { EvidenceChip } from '../../components/ActivityForm'
import { Button, Card, CardHeader, Empty, Modal, PageHeader, Progress, StatusBadge, Tabs } from '../../components/ui'
import { REQUEST_TYPES } from '../../data/config'
import { fmtDate, fmtTime, money } from '../../lib/format'

export default function WorkerRequests() {
  const { me, state, dispatch, toast } = useApp()
  const [tab, setTab] = useState('todas')
  const [form, setForm] = useState(false)
  const [detail, setDetail] = useState(null)
  const mine = state.requests.filter((q) => q.empId === me.id).sort((a, b) => b.createdAt - a.createdAt)
  const list = tab === 'todas' ? mine : mine.filter((q) => q.status === tab)
  const loans = state.loans.filter((l) => l.empId === me.id)
  const count = (s) => mine.filter((q) => q.status === s).length

  return (
    <div className="space-y-5">
      <PageHeader title="Solicitudes" subtitle="Vacaciones, permisos, licencias, horas extra y préstamos." actions={<Button icon={Plus} onClick={() => setForm(true)}>Nueva solicitud</Button>} />

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <div className="px-4 pt-4 sm:px-5">
            <Tabs value={tab} onChange={setTab} tabs={[{ value: 'todas', label: 'Todas', count: mine.length }, { value: 'pendiente', label: 'Pendientes', count: count('pendiente') }, { value: 'aprobada', label: 'Aprobadas', count: count('aprobada') }, { value: 'rechazada', label: 'Rechazadas', count: count('rechazada') }]} />
          </div>
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {list.length === 0 && <Empty title="Nada por aquí" text="Cuando envíes solicitudes aparecerán en esta lista." />}
            {list.map((q) => <RequestItem key={q.id} q={q} onClick={() => setDetail(q)} />)}
          </div>
        </Card>

        <Card className="self-start">
          <CardHeader title="Mis préstamos" icon={HandCoins} />
          <div className="space-y-3 p-4 sm:p-5">
            {loans.length === 0 && <Empty title="Sin préstamos" text="Puedes solicitar un préstamo de libre inversión con descuento por nómina." />}
            {loans.map((l) => {
              const balance = l.amount - l.paid * l.installmentValue
              return (
                <div key={l.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold">{money(l.amount)}</p>
                    <StatusBadge status={l.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">Desde {fmtDate(l.startDate)} · cuota {money(l.installmentValue)}</p>
                  <Progress value={(l.paid / l.installments) * 100} tone="bg-emerald-500" className="mt-3" />
                  <div className="mt-2 flex justify-between text-xs">
                    <span className="text-slate-500">{l.paid} de {l.installments} cuotas</span>
                    <span className="font-semibold">Saldo {money(balance)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {form && <RequestForm open onClose={() => setForm(false)} />}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? REQUEST_TYPES[detail.type].label : ''}
        subtitle={detail ? `Radicado ${detail.id} · ${fmtDate(new Date(detail.createdAt))}` : ''}
        footer={
          detail?.status === 'pendiente' && (
            <Button variant="danger" icon={Trash2} onClick={() => { dispatch({ type: 'request/cancel', id: detail.id }); toast('Solicitud cancelada'); setDetail(null) }}>
              Cancelar solicitud
            </Button>
          )
        }
      >
        {detail && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Estado</dt><dd><StatusBadge status={detail.status} /></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Detalle</dt><dd className="text-right font-semibold">{requestDetail(detail)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Motivo</dt><dd className="text-right">{detail.reason}</dd></div>
            {detail.reviewedBy && (
              <>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Revisado por</dt><dd className="text-right">{detail.reviewedBy}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-slate-500">Fecha revisión</dt><dd className="text-right">{fmtDate(new Date(detail.reviewedAt))} · {fmtTime(detail.reviewedAt)}</dd></div>
              </>
            )}
            {detail.evidence?.length > 0 && <div><p className="label">Soportes</p><div className="flex flex-wrap gap-1.5">{detail.evidence.map((f, i) => <EvidenceChip key={i} file={f} />)}</div></div>}
            {detail.comment && <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">💬 {detail.comment}</div>}
          </dl>
        )}
      </Modal>
    </div>
  )
}
