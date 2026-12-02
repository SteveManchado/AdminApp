import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Search, Download, CalendarClock, ShieldCheck } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, CardHeader, PageHeader, Tabs, Empty, PRESENCE } from '../../components/ui'
import { ATT_STATUS } from '../worker/Shift'
import { SHIFTS, SEDES } from '../../data/config'
import { fmtDay, fmtTime, hm, isoDate, cx } from '../../lib/format'
import { returnText } from '../../components/RequestItem'
import CheckInDetail, { GeoBadge } from '../../components/CheckInDetail'

const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 } }

export default function AdminAttendance() {
  const { state, presence, empById, clockFor, toast, dispatch, today } = useApp()
  const permisoToday = (empId) => state.requests.find((q) => q.empId === empId && q.status === 'aprobada' && q.startTime && q.from === today && ['permiso', 'licencia'].includes(q.type))
  const [tab, setTab] = useState('vivo')
  const [q, setQ] = useState('')
  const [area, setArea] = useState('todas')
  const [status, setStatus] = useState('todos')
  const [days, setDays] = useState(14)
  const [sede, setSede] = useState('todas')
  const [verify, setVerify] = useState(null)
  const areas = [...new Set(state.employees.map((e) => e.area))]
  const matchEmp = (e, s = e.sede) => (area === 'todas' || e.area === area) && (sede === 'todas' || s === sede) && e.name.toLowerCase().includes(q.toLowerCase())

  const live = state.employees.map((e) => ({ e, p: presence(e), c: clockFor(e.id) })).filter(({ e, c }) => matchEmp(e, c?.sede || e.sede))
  const since = isoDate(new Date(Date.now() - days * 86400000))
  const records = useMemo(
    () => state.attendance.filter((a) => a.date >= since && (status === 'todos' || a.status === status) && matchEmp(empById[a.empId], a.sede)).sort((a, b) => (a.date < b.date ? 1 : -1)),
    [state.attendance, since, status, area, q, sede], // eslint-disable-line
  )

  const byArea = useMemo(() => {
    const r = {}
    state.attendance.filter((a) => a.date >= since).forEach((a) => {
      const ar = empById[a.empId].area
      r[ar] ??= { area: ar, ok: 0, tarde: 0, ausente: 0, extra: 0 }
      if (a.status in r[ar]) r[ar][a.status]++
      r[ar].extra += a.overtimeMins / 60
    })
    return Object.values(r).map((x) => ({ ...x, puntualidad: Math.round((x.ok / (x.ok + x.tarde || 1)) * 100), extra: Math.round(x.extra) }))
  }, [state.attendance, since]) // eslint-disable-line
  const ranking = useMemo(() => {
    const r = {}
    state.attendance.filter((a) => a.date >= since && a.status === 'tarde').forEach((a) => {
      r[a.empId] ??= { emp: empById[a.empId], n: 0, mins: 0 }
      r[a.empId].n++
      r[a.empId].mins += a.lateMins
    })
    return Object.values(r).sort((a, b) => b.n - a.n).slice(0, 6)
  }, [state.attendance, since]) // eslint-disable-line

  const filters = (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" placeholder="Buscar colaborador…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <select className="input sm:w-44" value={area} onChange={(e) => setArea(e.target.value)}>
        <option value="todas">Todas las áreas</option>
        {areas.map((a) => <option key={a}>{a}</option>)}
      </select>
      <select className="input sm:w-48" value={sede} onChange={(e) => setSede(e.target.value)}>
        <option value="todas">Todas las sedes</option>
        {Object.values(SEDES).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
  )

  return (
    <div className="space-y-5">
      <PageHeader title="Asistencia y turnos" subtitle="Monitorea en tiempo real y analiza el comportamiento histórico." actions={<Button variant="secondary" icon={Download} onClick={() => toast('Exportación a Excel disponible en la versión completa')}>Exportar</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'vivo', label: 'En vivo' }, { value: 'historial', label: 'Historial' }, { value: 'analisis', label: 'Análisis' }]} />

      {tab === 'vivo' && (
        <>
          {filters}
          <div className="flex flex-wrap gap-2">
            {['working', 'break', 'permiso', 'pending', 'ausente', 'vacaciones', 'done', 'off'].map((k) => {
              const n = live.filter((x) => x.p === k).length
              return n ? <Badge key={k} tone={PRESENCE[k].tone} dot>{PRESENCE[k].label}: {n}</Badge> : null
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {live.map(({ e, p, c }) => {
              const perm = permisoToday(e.id)
              const showPerm = perm && (p === 'permiso' || c?.endedBy === 'permiso' || c?.breaks.some((b) => b.kind === 'permiso'))
              const validated = state.permisoChecks?.[`${e.id}-${today}`]
              return (
                <Link key={e.id} to={`/admin/empleados/${e.id}`}>
                  <Card className={cx('p-3.5 transition hover:border-brand-200', p === 'permiso' && 'border-violet-200')}>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar emp={e} size={42} />
                        <span className={cx('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white', { working: 'bg-emerald-500', break: 'bg-amber-400', ausente: 'bg-rose-500', vacaciones: 'bg-violet-500', licencia: 'bg-violet-500', permiso: 'bg-fuchsia-400', done: 'bg-sky-400' }[p] || 'bg-slate-300')} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{e.name}</p>
                        <p className="truncate text-xs text-slate-500">{SHIFTS[e.shift].start}–{SHIFTS[e.shift].end} · {SEDES[c?.sede || e.sede].short}</p>
                      </div>
                      <div className="text-right">
                        <Badge tone={PRESENCE[p].tone}>{PRESENCE[p].label}</Badge>
                        {c && <p className="tabular mt-1 text-[11px] text-slate-400">desde {fmtTime(c.in)}</p>}
                        {c?.geo && <GeoBadge geo={c.geo} className="mt-1" onClick={(ev) => { ev.preventDefault(); setVerify({ rec: { ...c, date: today }, emp: e }) }} />}
                      </div>
                    </div>
                    {showPerm && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-800">
                        <CalendarClock size={14} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">
                          Permiso {perm.endTime && (c?.permisoReturn ?? perm.returns) !== 'unknown' ? `${perm.startTime}–${c?.permisoEta || perm.endTime}` : `desde ${perm.startTime}`} · {returnText(c?.permisoReturn ?? perm.returns)}
                        </span>
                        {validated ? (
                          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-600"><ShieldCheck size={13} /> Validado</span>
                        ) : (
                          <button
                            onClick={(ev) => { ev.preventDefault(); dispatch({ type: 'permiso/validate', empId: e.id }); toast(`Permiso de ${e.name.split(' ')[0]} validado`) }}
                            className="shrink-0 rounded-lg bg-violet-600 px-2.5 py-1 font-semibold text-white hover:bg-violet-700"
                          >
                            Validar
                          </button>
                        )}
                      </div>
                    )}
                  </Card>
                </Link>
              )
            })}
          </div>
        </>
      )}

      {tab === 'historial' && (
        <Card>
          <div className="space-y-2 p-4 sm:p-5">
            {filters}
            <div className="flex flex-col gap-2 sm:flex-row">
              <select className="input sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="todos">Todos los estados</option>
                {Object.entries(ATT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select className="input sm:w-44" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                {[7, 14, 30, 60].map((d) => <option key={d} value={d}>Últimos {d} días</option>)}
              </select>
              <p className="self-center text-xs text-slate-500 sm:ml-auto">{records.length} registros</p>
            </div>
          </div>
          {records.length === 0 && <Empty />}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-y border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
                <tr>{['Colaborador', 'Fecha', 'Turno', 'Sede', 'Verificación', 'Entrada', 'Salida', 'Trabajado', 'Extra', 'Estado'].map((h) => <th key={h} className={cx('whitespace-nowrap px-4 py-2.5', ['Turno', 'Extra'].includes(h) && 'hidden 2xl:table-cell')}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.slice(0, 120).map((a) => {
                  const e = empById[a.empId]
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5"><div className="flex items-center gap-2"><Avatar emp={e} size={28} /><span className="whitespace-nowrap font-semibold">{e.name.split(' ').slice(0, 2).join(' ')}</span></div></td>
                      <td className="whitespace-nowrap px-4 py-2.5 capitalize">{fmtDay(a.date)}</td>
                      <td className="hidden px-4 py-2.5 2xl:table-cell">{a.shift}</td>
                      <td className="whitespace-nowrap px-4 py-2.5">{a.sede ? SEDES[a.sede].short : '—'}</td>
                      <td className="px-4 py-2.5"><GeoBadge geo={a.geo} onClick={a.geo ? () => setVerify({ rec: a, emp: e }) : undefined} /></td>
                      <td className="tabular whitespace-nowrap px-4 py-2.5">{fmtTime(a.in)}</td>
                      <td className="tabular whitespace-nowrap px-4 py-2.5">{fmtTime(a.out)}</td>
                      <td className="tabular px-4 py-2.5 font-semibold">{a.workedMins ? hm(a.workedMins) : '—'}</td>
                      <td className="tabular hidden whitespace-nowrap px-4 py-2.5 2xl:table-cell">{a.overtimeMins ? <span className="text-violet-600">+{hm(a.overtimeMins)}</span> : '—'}</td>
                      <td className="px-4 py-2.5"><Badge tone={ATT_STATUS[a.status].tone} dot>{ATT_STATUS[a.status].label}{a.lateMins ? ` ${a.lateMins}m` : ''}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-slate-100 md:hidden">
            {records.slice(0, 60).map((a) => {
              const e = empById[a.empId]
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar emp={e} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.name.split(' ').slice(0, 2).join(' ')}</p>
                    <p className="tabular text-xs capitalize text-slate-500">{fmtDay(a.date)} · {a.in ? `${fmtTime(a.in)}–${fmtTime(a.out)} · ${SEDES[a.sede]?.short}` : 'sin marcación'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={ATT_STATUS[a.status].tone}>{ATT_STATUS[a.status].label}</Badge>
                    {a.geo && <GeoBadge geo={a.geo} onClick={() => setVerify({ rec: a, emp: e })} />}
                  </div>
                </div>
              )
            })}
          </div>
          {records.length > 120 && <p className="p-4 text-center text-xs text-slate-500">Mostrando los primeros 120 registros</p>}
        </Card>
      )}

      {tab === 'analisis' && (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader title="Puntualidad por área" subtitle={`% llegadas a tiempo · ${days} días`} />
            <div className="h-72 px-2 pb-3 pt-4">
              <ResponsiveContainer>
                <BarChart data={byArea} layout="vertical" margin={{ left: 10, right: 24 }}>
                  <CartesianGrid horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="area" width={110} tickLine={false} axisLine={false} />
                  <Tooltip {...tip} formatter={(v) => `${v}%`} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="puntualidad" name="Puntualidad" fill="#6366f1" radius={[0, 6, 6, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader title="Horas adicionales por área" subtitle={`Tiempo sobre la jornada · ${days} días`} />
            <div className="h-72 px-2 pb-3 pt-4">
              <ResponsiveContainer>
                <BarChart data={byArea} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="area" tickLine={false} axisLine={false} interval={0} tickFormatter={(v) => v.split(' ')[0]} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip {...tip} formatter={(v) => `${v} h`} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="extra" name="Horas" fill="#fb923c" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="xl:col-span-2">
            <CardHeader title="Colaboradores con más llegadas tarde" subtitle={`Últimos ${days} días`} />
            <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {ranking.map((r, i) => (
                <div key={r.emp.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <span className="w-5 text-center text-sm font-extrabold text-slate-300">{i + 1}</span>
                  <Avatar emp={r.emp} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.emp.name}</p>
                    <p className="text-xs text-slate-500">{r.emp.area}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-amber-600">{r.n}×</p>
                    <p className="text-[11px] text-slate-400">{r.mins} min</p>
                  </div>
                </div>
              ))}
              {ranking.length === 0 && <p className="text-sm text-slate-500">Sin llegadas tarde en el periodo 🎉</p>}
            </div>
          </Card>
        </div>
      )}
      {verify && <CheckInDetail rec={verify.rec} emp={verify.emp} onClose={() => setVerify(null)} />}
    </div>
  )
}
