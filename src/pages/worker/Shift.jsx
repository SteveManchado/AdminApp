import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts'
import { CalendarDays, Clock3, AlarmClockOff, TrendingUp } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import ClockCard from '../../components/ClockCard'
import { Card, CardHeader, PageHeader, Stat, Badge, Tabs } from '../../components/ui'
import { SHIFTS, DAY_NAMES, SEDES } from '../../data/config'
import { fmtDay, fmtTime, hm, cx } from '../../lib/format'

export const ATT_STATUS = {
  ok: { label: 'A tiempo', tone: 'emerald' },
  tarde: { label: 'Tarde', tone: 'amber' },
  ausente: { label: 'Ausente', tone: 'rose' },
  vacaciones: { label: 'Vacaciones', tone: 'sky' },
  licencia: { label: 'Licencia', tone: 'violet' },
}

export default function WorkerShift() {
  const { me, state } = useApp()
  const [range, setRange] = useState('14')
  const shift = SHIFTS[me.shift]
  const records = useMemo(() => state.attendance.filter((a) => a.empId === me.id).sort((a, b) => (a.date < b.date ? 1 : -1)), [state.attendance, me.id])
  const recent = records.slice(0, Number(range))
  const worked = recent.reduce((s, a) => s + a.workedMins, 0)
  const late = recent.filter((a) => a.status === 'tarde').length
  const overtime = recent.reduce((s, a) => s + a.overtimeMins, 0)
  const chart = [...recent].reverse().map((a) => ({ day: fmtDay(a.date).replace('.', ''), horas: +(a.workedMins / 60).toFixed(1) }))

  return (
    <div className="space-y-5">
      <PageHeader title="Mi turno" subtitle="Marca tu jornada y revisa tu historial de asistencia." />
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <ClockCard />
        <Card>
          <CardHeader title="Mi horario" subtitle={shift.name} icon={CalendarDays} />
          <div className="grid grid-cols-7 gap-1.5 p-4 sm:p-5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const on = shift.days.includes(d)
              const isToday = new Date().getDay() === d
              return (
                <div key={d} className={cx('flex flex-col items-center rounded-xl py-2.5 text-center', on ? 'bg-brand-50' : 'bg-slate-50', isToday && 'ring-2 ring-brand-400')}>
                  <span className="text-[10px] font-bold uppercase text-slate-500">{DAY_NAMES[d]}</span>
                  <span className={cx('mt-1 text-[10px] font-semibold leading-tight', on ? 'text-brand-700' : 'text-slate-400')}>{on ? shift.start : 'Libre'}</span>
                  {on && <span className="text-[10px] leading-tight text-brand-500">{shift.end}</span>}
                </div>
              )
            })}
          </div>
          <div className="mx-4 mb-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:mx-5 sm:mb-5">
            Descanso reglamentario: <b>{me.shift === 'ADM' ? '60 min (almuerzo)' : '30 min'}</b>. Tolerancia de llegada: <b>5 min</b>.
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">Resumen de asistencia</h2>
        <Tabs value={range} onChange={setRange} tabs={[{ value: '7', label: '7 turnos' }, { value: '14', label: '14 turnos' }, { value: '30', label: '30 turnos' }]} />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Horas trabajadas" value={hm(worked)} icon={Clock3} />
        <Stat label="Turnos registrados" value={recent.length} icon={CalendarDays} tone="sky" />
        <Stat label="Llegadas tarde" value={late} icon={AlarmClockOff} tone={late ? 'amber' : 'emerald'} />
        <Stat label="Tiempo adicional" value={hm(overtime)} icon={TrendingUp} tone="violet" />
      </div>

      <Card>
        <CardHeader title="Horas por turno" subtitle="Meta: 8 horas efectivas" />
        <div className="h-56 px-2 pb-3 pt-4 sm:h-64">
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ left: -20, right: 8 }}>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
              <YAxis tickLine={false} axisLine={false} domain={[0, 11]} />
              <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`${v} h`, 'Trabajado']} />
              <ReferenceLine y={8} stroke="#fb923c" strokeDasharray="4 4" />
              <Bar dataKey="horas" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <CardHeader title="Historial de marcaciones" />
        {/* Tabla escritorio */}
        <div className="mt-3 hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
              <tr>
                {['Fecha', 'Sede', 'Entrada', 'Salida', 'Descanso', 'Trabajado', 'Extra', 'Estado'].map((h) => <th key={h} className="px-5 py-2.5">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-semibold capitalize">{fmtDay(a.date)}</td>
                  <td className="whitespace-nowrap px-5 py-3">{a.sede ? SEDES[a.sede].short : '—'}</td>
                  <td className="tabular px-5 py-3">{fmtTime(a.in)}</td>
                  <td className="tabular px-5 py-3">{fmtTime(a.out)}</td>
                  <td className="tabular px-5 py-3">{a.breakMins ? hm(a.breakMins) : '—'}</td>
                  <td className="tabular px-5 py-3 font-semibold">{a.workedMins ? hm(a.workedMins) : '—'}</td>
                  <td className="tabular px-5 py-3">{a.overtimeMins ? <span className="font-semibold text-violet-600">+{hm(a.overtimeMins)}</span> : '—'}</td>
                  <td className="px-5 py-3"><Badge tone={ATT_STATUS[a.status].tone} dot>{ATT_STATUS[a.status].label}{a.lateMins ? ` · ${a.lateMins}m` : ''}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Lista móvil */}
        <div className="mt-2 divide-y divide-slate-100 md:hidden">
          {recent.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-semibold capitalize">{fmtDay(a.date)}</p>
                <p className="tabular text-xs text-slate-500">{a.in ? `${fmtTime(a.in)} → ${fmtTime(a.out)} · ${SEDES[a.sede]?.short}` : 'Sin marcación'}</p>
              </div>
              <div className="text-right">
                <p className="tabular text-sm font-bold">{a.workedMins ? hm(a.workedMins) : '—'}</p>
                <Badge tone={ATT_STATUS[a.status].tone}>{ATT_STATUS[a.status].label}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
