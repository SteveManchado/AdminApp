import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { Users, Inbox, Wallet, Target, ChevronRight, Activity, History } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, CardHeader, PageHeader, Stat, PRESENCE } from '../../components/ui'
import RequestItem from '../../components/RequestItem'
import { lastMonths, monthLabel, monthSummary } from '../../lib/payroll'
import { moneyShort, money, fmtDay, fmtTime, isoDate } from '../../lib/format'

const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 } }
const PRESENCE_COLORS = { permiso: '#c084fc', working: '#10b981', break: '#f59e0b', pending: '#cbd5e1', ausente: '#f43f5e', vacaciones: '#8b5cf6', licencia: '#a78bfa', done: '#38bdf8', off: '#e2e8f0' }

export default function AdminDashboard() {
  const { state, presence, empById, me } = useApp()
  const months = lastMonths(6)
  const summaries = useMemo(() => months.map((mk) => monthSummary(mk, state)), [state]) // eslint-disable-line
  const current = summaries[summaries.length - 1]
  const prev = summaries[summaries.length - 2]

  const live = state.employees.map((e) => ({ e, p: presence(e) }))
  const counts = live.reduce((acc, { p }) => ({ ...acc, [p]: (acc[p] || 0) + 1 }), {})
  const onShift = (counts.working || 0) + (counts.break || 0)
  const expected = onShift + (counts.pending || 0) + (counts.ausente || 0)
  const pie = Object.entries(counts).filter(([k]) => k !== 'off').map(([k, v]) => ({ name: PRESENCE[k].label, value: v, key: k }))

  const att = useMemo(() => {
    const days = {}
    const since = isoDate(new Date(Date.now() - 14 * 86400000))
    state.attendance.filter((a) => a.date >= since).forEach((a) => {
      days[a.date] ??= { day: fmtDay(a.date).replace('.', ''), ok: 0, tarde: 0, ausente: 0 }
      if (a.status in days[a.date]) days[a.date][a.status]++
    })
    return Object.keys(days).sort().map((k) => days[k])
  }, [state.attendance])
  const last30 = state.attendance.filter((a) => a.date >= isoDate(new Date(Date.now() - 30 * 86400000)) && ['ok', 'tarde'].includes(a.status))
  const punctuality = Math.round((last30.filter((a) => a.status === 'ok').length / (last30.length || 1)) * 100)
  const pending = state.requests.filter((q) => q.status === 'pendiente').sort((a, b) => b.createdAt - a.createdAt)
  const payrollTrend = summaries.map((s) => ({ mes: monthLabel(s.mk), costo: Math.round((s.gross + s.employer) / 1e6), neto: Math.round(s.net / 1e6) }))
  const delta = (((current.gross - prev.gross) / prev.gross) * 100).toFixed(1)

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={`Buen día, ${me.name.split(' ')[0]}`}
        subtitle="Así va tu operación hoy en Andina Logística."
        actions={<Link to="/admin/aprobaciones"><Button icon={Inbox}>Revisar {pending.length} pendientes</Button></Link>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="En turno ahora" value={`${onShift}/${expected}`} hint={`${counts.break || 0} en descanso`} icon={Users} tone="emerald" />
        <Stat label="Solicitudes pendientes" value={pending.length} hint="por aprobar" icon={Inbox} tone="amber" />
        <Stat label="Costo nómina del mes" value={moneyShort(current.gross + current.employer)} trend={`${delta > 0 ? '+' : ''}${delta}%`} hint="vs mes anterior" icon={Wallet} />
        <Stat label="Puntualidad (30 días)" value={`${punctuality}%`} hint="llegadas a tiempo" icon={Target} tone="sky" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Asistencia últimos 14 días" subtitle="Registros por estado" icon={Activity} />
          <div className="h-64 px-2 pb-3 pt-4">
            <ResponsiveContainer>
              <BarChart data={att} margin={{ left: -20, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={10} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip {...tip} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="ok" name="A tiempo" stackId="a" fill="#6366f1" maxBarSize={26} />
                <Bar dataKey="tarde" name="Tarde" stackId="a" fill="#f59e0b" />
                <Bar dataKey="ausente" name="Ausente" stackId="a" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Presencia en vivo" subtitle="Actualizado al segundo" action={<Badge tone="emerald" dot>En vivo</Badge>} />
          <div className="relative h-44">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pie} dataKey="value" innerRadius={52} outerRadius={74} paddingAngle={2} stroke="none">
                  {pie.map((p) => <Cell key={p.key} fill={PRESENCE_COLORS[p.key]} />)}
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold">{onShift}</span>
              <span className="text-[11px] text-slate-500">activos</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 px-5 pb-5 text-xs">
            {pie.map((p) => (
              <div key={p.key} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2 rounded-full" style={{ background: PRESENCE_COLORS[p.key] }} />{p.name}</span>
                <b>{p.value}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Solicitudes por aprobar" action={<Link to="/admin/aprobaciones" className="flex items-center text-xs font-semibold text-brand-600">Ver bandeja <ChevronRight size={14} /></Link>} />
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {pending.slice(0, 5).map((q) => (
              <div key={q.id} className="flex items-center">
                <div className="hidden pl-5 sm:block"><Avatar emp={empById[q.empId]} size={30} /></div>
                <div className="min-w-0 flex-1">
                  <RequestItem q={q} right={<span className="hidden text-xs text-slate-500 md:block">{empById[q.empId].name.split(' ').slice(0, 2).join(' ')}</span>} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Costo de nómina" subtitle="Millones COP · 6 meses" />
          <div className="h-52 px-2 pb-3 pt-4">
            <ResponsiveContainer>
              <AreaChart data={payrollTrend} margin={{ left: -20, right: 8 }}>
                <defs>
                  <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6366f1" stopOpacity={0.35} /><stop offset="1" stopColor="#6366f1" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="mes" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip {...tip} formatter={(v) => `$${v} M`} />
                <Area type="monotone" dataKey="costo" name="Costo total" stroke="#6366f1" strokeWidth={2.5} fill="url(#gc)" />
                <Area type="monotone" dataKey="neto" name="Neto pagado" stroke="#fb923c" strokeWidth={2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="px-5 pb-5 text-xs text-slate-500">Neto este mes: <b className="text-ink">{money(current.net)}</b></p>
        </Card>
      </div>

      <Card>
        <CardHeader title="Actividad reciente del panel" subtitle="Auditoría de acciones administrativas" icon={History} />
        <div className="p-4 sm:p-5">
          {state.audit.length === 0 ? (
            <p className="text-sm text-slate-500">Aún no hay acciones registradas en esta sesión. Aprueba una solicitud o edita un empleado para verlas aquí.</p>
          ) : (
            <ol className="space-y-3">
              {state.audit.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <span className="flex-1">{a.text}</span>
                  <span className="text-xs text-slate-400">{fmtTime(a.at)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>
    </div>
  )
}
