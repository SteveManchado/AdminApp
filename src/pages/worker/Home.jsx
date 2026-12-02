import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Palmtree, CalendarClock, Timer, HandCoins, FileText, Receipt, ChevronRight, Megaphone, Wallet } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import ClockCard from '../../components/ClockCard'
import RequestForm from '../../components/RequestForm'
import RequestItem from '../../components/RequestItem'
import { Card, CardHeader, Empty, Progress, Badge } from '../../components/ui'
import { money, fmtDate, hm, cx } from '../../lib/format'
import { payslip } from '../../lib/payroll'

export default function WorkerHome() {
  const { me, state, today } = useApp()
  const [form, setForm] = useState(null)
  const mine = state.requests.filter((q) => q.empId === me.id).sort((a, b) => b.createdAt - a.createdAt)
  const loan = state.loans.find((l) => l.empId === me.id && l.status === 'activo')
  const mk = today.slice(0, 7)
  const slip = useMemo(() => payslip(me, mk, state), [me, mk, state])
  const monthAtt = state.attendance.filter((a) => a.empId === me.id && a.date.startsWith(mk))
  const worked = monthAtt.reduce((s, a) => s + a.workedMins, 0)
  const extras = mine.filter((q) => q.type === 'horas_extra' && q.status === 'aprobada' && q.date?.startsWith(mk)).reduce((s, q) => s + q.hours, 0)

  const quick = [
    { label: 'Vacaciones', icon: Palmtree, tone: 'bg-sky-50 text-sky-600', onClick: () => setForm('vacaciones') },
    { label: 'Permiso', icon: CalendarClock, tone: 'bg-violet-50 text-violet-600', onClick: () => setForm('permiso') },
    { label: 'Horas extra', icon: Timer, tone: 'bg-amber-50 text-amber-600', onClick: () => setForm('horas_extra') },
    { label: 'Préstamo', icon: HandCoins, tone: 'bg-emerald-50 text-emerald-600', onClick: () => setForm('prestamo') },
    { label: 'Certificado', icon: FileText, tone: 'bg-brand-50 text-brand-600', to: '/app/documentos' },
    { label: 'Desprendible', icon: Receipt, tone: 'bg-rose-50 text-rose-600', to: '/app/documentos' },
  ]

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-sm text-slate-500">{new Date().getHours() < 12 ? 'Buenos días' : new Date().getHours() < 19 ? 'Buenas tardes' : 'Buenas noches'},</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{me.name.split(' ')[0]} 👋</h1>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <ClockCard compact />
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-bold text-ink">Accesos rápidos</p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-3">
            {quick.map((q) => {
              const inner = (
                <>
                  <span className={cx('grid h-11 w-11 place-items-center rounded-2xl', q.tone)}>
                    <q.icon size={20} />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">{q.label}</span>
                </>
              )
              const cls = 'flex flex-col items-center gap-1.5 rounded-2xl p-2 py-3 text-center transition hover:bg-slate-50 active:scale-95'
              return q.to ? (
                <Link key={q.label} to={q.to} className={cls}>{inner}</Link>
              ) : (
                <button key={q.label} onClick={q.onClick} className={cls}>{inner}</button>
              )
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Vacaciones disponibles</p>
          <p className="mt-1 text-2xl font-extrabold text-ink">{me.vacationBalance} <span className="text-sm font-semibold text-slate-400">días</span></p>
          <Progress value={(me.vacationBalance / 30) * 100} tone="bg-sky-500" className="mt-3" />
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Horas este mes</p>
          <p className="mt-1 text-2xl font-extrabold text-ink">{hm(worked)}</p>
          <p className="mt-2 text-xs text-slate-500">+{extras} h extra aprobadas</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Neto estimado del mes</p>
          <p className="tabular mt-1 text-xl font-extrabold text-ink sm:text-2xl">{money(slip.net)}</p>
          <p className="mt-2 text-xs text-slate-500">Pago: 30 de {fmtDate(today, { month: 'long' })}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Préstamo activo</p>
          {loan ? (
            <>
              <p className="tabular mt-1 text-xl font-extrabold text-ink sm:text-2xl">{money(loan.amount - loan.paid * loan.installmentValue)}</p>
              <Progress value={(loan.paid / loan.installments) * 100} tone="bg-emerald-500" className="mt-3" />
              <p className="mt-1 text-[11px] text-slate-500">{loan.paid}/{loan.installments} cuotas pagadas</p>
            </>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><Wallet size={15} /> Sin préstamos</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Mis solicitudes recientes" action={<Link to="/app/solicitudes" className="flex items-center text-xs font-semibold text-brand-600">Ver todas <ChevronRight size={14} /></Link>} />
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {mine.length === 0 && <Empty title="Aún no tienes solicitudes" />}
            {mine.slice(0, 5).map((q) => <RequestItem key={q.id} q={q} />)}
          </div>
        </Card>
        <Card>
          <CardHeader title="Comunicados" icon={Megaphone} />
          <div className="space-y-3 p-4 sm:p-5">
            {state.announcements.map((n) => (
              <div key={n.id} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{n.tag}</Badge>
                  <span className="text-[11px] text-slate-400">{fmtDate(n.date, { day: 'numeric', month: 'short' })}</span>
                </div>
                <p className="mt-2 text-sm font-bold text-ink">{n.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{n.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {form && <RequestForm open onClose={() => setForm(null)} initialType={form} />}
    </div>
  )
}
