import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { Plus, Search, Check, MessageSquareWarning, ClipboardList, ListChecks, Timer, AlertTriangle, Trash2 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Modal, PageHeader, Stat, Tabs } from '../../components/ui'
import { ActivityRow, TaskCard } from '../../components/ActivityBits'
import { SEDES, AREA_FUNCTIONS, PRIORITY, TASK_STATUS, ACTIVITY_STATUS } from '../../data/config'
import { fmtDay, hm, isoDate, cx } from '../../lib/format'

const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 } }

function AssignModal({ onClose }) {
  const { state, dispatch, toast, today } = useApp()
  const workers = state.employees.filter((e) => e.role === 'worker')
  const [area, setArea] = useState('todas')
  const [sel, setSel] = useState([])
  const [f, setF] = useState({ title: '', description: '', function: '', priority: 'media', due: today, estimatedHours: 2, sede: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const shown = workers.filter((e) => area === 'todas' || e.area === area)
  const fnOptions = [...new Set((area === 'todas' ? Object.values(AREA_FUNCTIONS).flat() : AREA_FUNCTIONS[area]) || [])]
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])

  const submit = (e) => {
    e.preventDefault()
    if (!sel.length) return toast('Selecciona al menos un colaborador', 'error')
    dispatch({ type: 'task/create', empIds: sel, data: { ...f, function: f.function || f.title, estimatedHours: Number(f.estimatedHours), sede: f.sede || null } })
    toast(`Tarea asignada a ${sel.length} colaborador(es)`)
    onClose()
  }

  return (
    <Modal open onClose={onClose} wide title="Asignar tarea" subtitle="Los colaboradores la verán en su módulo de actividades." footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="task-form">Asignar a {sel.length || '…'}</Button></>}>
      <form id="task-form" onSubmit={submit} className="grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <Field label="Título de la tarea"><input required className="input" value={f.title} onChange={set('title')} placeholder="Ej.: Inventario general pasillo C" /></Field>
          <Field label="Descripción / entregable esperado"><textarea rows={3} className="input resize-none" value={f.description} onChange={set('description')} /></Field>
          <Field label="Función relacionada">
            <input className="input" list="fn-list" value={f.function} onChange={set('function')} placeholder="Elige o escribe una función" />
            <datalist id="fn-list">{fnOptions.map((x) => <option key={x} value={x} />)}</datalist>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prioridad">
              <select className="input" value={f.priority} onChange={set('priority')}>{Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
            </Field>
            <Field label="Fecha límite"><input type="date" className="input" value={f.due} min={today} onChange={set('due')} /></Field>
            <Field label="Horas estimadas"><input type="number" min="0.5" step="0.5" className="input" value={f.estimatedHours} onChange={set('estimatedHours')} /></Field>
            <Field label="Sede">
              <select className="input" value={f.sede} onChange={set('sede')}>
                <option value="">Cualquiera</option>
                {Object.values(SEDES).map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <div className="flex min-h-0 flex-col">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="label mb-0">Colaboradores ({sel.length})</span>
            <select className="rounded-lg border border-slate-200 px-2 py-1 text-xs" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="todas">Todas las áreas</option>
              {Object.keys(AREA_FUNCTIONS).map((a) => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 md:max-h-[22rem]">
            {shown.map((e) => (
              <label key={e.id} className={cx('flex cursor-pointer items-center gap-3 px-3 py-2', sel.includes(e.id) && 'bg-brand-50/60')}>
                <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={sel.includes(e.id)} onChange={() => toggle(e.id)} />
                <Avatar emp={e} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{e.name}</span>
                  <span className="block truncate text-[11px] text-slate-500">{e.position} · {SEDES[e.sede].short}</span>
                </span>
              </label>
            ))}
          </div>
          <button type="button" onClick={() => setSel([...new Set([...sel, ...shown.map((e) => e.id)])])} className="mt-2 self-start text-xs font-semibold text-brand-600">Seleccionar todos los visibles</button>
        </div>
      </form>
    </Modal>
  )
}

export default function AdminActivities() {
  const { state, empById, dispatch, toast, today } = useApp()
  const [tab, setTab] = useState('registro')
  const [assign, setAssign] = useState(false)
  const [q, setQ] = useState('')
  const [area, setArea] = useState('todas')
  const [sede, setSede] = useState('todas')
  const [status, setStatus] = useState('registrada')
  const [review, setReview] = useState(null)
  const [comment, setComment] = useState('')

  const since = isoDate(new Date(Date.now() - 6 * 86400000))
  const match = (empId, a, s) => {
    const e = empById[empId]
    return e && (area === 'todas' || (a ?? e.area) === area) && (sede === 'todas' || (s ?? e.sede) === sede) && e.name.toLowerCase().includes(q.toLowerCase())
  }
  const acts = useMemo(
    () => state.activities.filter((a) => (status === 'todas' || a.status === status) && match(a.empId, a.area, a.sede)).sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1)),
    [state.activities, status, area, sede, q], // eslint-disable-line
  )
  const week = state.activities.filter((a) => a.date >= since)
  const tasks = state.tasks.filter((t) => match(t.empId, null, t.sede))
  const overdue = state.tasks.filter((t) => t.status !== 'completada' && t.due < today).length
  const done = state.tasks.filter((t) => t.status === 'completada').length

  const chart = useMemo(() => {
    const byFn = {}, bySede = {}, byArea = {}
    week.forEach((a) => {
      byFn[a.function] = (byFn[a.function] || 0) + a.minutes
      bySede[a.sede] = (bySede[a.sede] || 0) + a.minutes
      byArea[a.area] = (byArea[a.area] || 0) + a.minutes
    })
    const h = (m) => Math.round(m / 60)
    return {
      fn: Object.entries(byFn).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, m]) => ({ name, horas: h(m) })),
      sede: Object.entries(bySede).map(([k, m]) => ({ key: k, name: SEDES[k].short, value: h(m) })),
      area: Object.entries(byArea).sort((a, b) => b[1] - a[1]).map(([name, m]) => ({ name, horas: h(m) })),
    }
  }, [week])

  const doReview = (a, st, c = '') => {
    dispatch({ type: 'activity/review', id: a.id, status: st, comment: c })
    toast(st === 'validada' ? 'Actividad validada' : 'Observación enviada al colaborador', st === 'validada' ? 'success' : 'error')
    setReview(null)
    setComment('')
  }
  const pendingCount = state.activities.filter((a) => a.status === 'registrada').length

  const filters = (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <div className="relative sm:col-span-2 xl:col-span-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" placeholder="Buscar colaborador…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
        <option value="todas">Todas las áreas</option>
        {Object.keys(AREA_FUNCTIONS).map((a) => <option key={a}>{a}</option>)}
      </select>
      <select className="input" value={sede} onChange={(e) => setSede(e.target.value)}>
        <option value="todas">Todas las sedes</option>
        {Object.values(SEDES).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      {tab === 'registro' && (
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="todas">Todos los estados</option>
          {Object.entries(ACTIVITY_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      <PageHeader title="Actividades y entregables" subtitle="Valida lo que sustenta cada colaborador y asigna tareas." actions={<Button icon={Plus} onClick={() => setAssign(true)}>Asignar tarea</Button>} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Horas sustentadas (7 días)" value={hm(week.reduce((s, a) => s + a.minutes, 0))} hint={`${week.length} actividades`} icon={Timer} />
        <Stat label="Por validar" value={pendingCount} hint="actividades registradas" icon={ListChecks} tone="amber" />
        <Stat label="Tareas abiertas" value={state.tasks.length - done} hint={`${overdue} vencidas`} icon={overdue ? AlertTriangle : ClipboardList} tone={overdue ? 'rose' : 'sky'} />
        <Stat label="Cumplimiento de tareas" value={`${Math.round((done / (state.tasks.length || 1)) * 100)}%`} hint={`${done} de ${state.tasks.length}`} icon={Check} tone="emerald" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'registro', label: 'Registro', count: pendingCount }, { value: 'tareas', label: 'Tareas asignadas', count: state.tasks.length - done }, { value: 'analisis', label: 'Análisis' }]} />

      {tab !== 'analisis' && filters}

      {tab === 'registro' && (
        <Card>
          <div className="flex items-center justify-between px-4 pt-4 text-xs text-slate-500 sm:px-5">
            <span>{acts.length} actividades</span>
            <span className="hidden sm:inline">Toca una actividad para ver comprobantes y validarla</span>
          </div>
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {acts.length === 0 && <Empty title="Sin actividades con estos filtros" />}
            {acts.slice(0, 80).map((a) => {
              const e = empById[a.empId]
              return (
                <ActivityRow
                  key={a.id}
                  a={a}
                  onClick={() => setReview(a)}
                  emp={<div className="flex flex-col items-center gap-1"><Avatar emp={e} size={34} /></div>}
                  right={
                    <span className="flex items-center gap-2">
                      <span className="hidden text-[11px] text-slate-400 md:inline">{e.name.split(' ').slice(0, 2).join(' ')} · {fmtDay(a.date)}</span>
                      <Badge tone={ACTIVITY_STATUS[a.status].tone} dot>{ACTIVITY_STATUS[a.status].label}</Badge>
                    </span>
                  }
                />
              )
            })}
          </div>
          {acts.length > 80 && <p className="p-4 text-center text-xs text-slate-500">Mostrando las 80 más recientes</p>}
        </Card>
      )}

      {tab === 'tareas' && (
        <div className="grid gap-4 lg:grid-cols-3">
          {Object.entries(TASK_STATUS).map(([k, v]) => {
            const col = tasks.filter((t) => t.status === k).sort((a, b) => (a.due < b.due ? -1 : 1))
            return (
              <div key={k} className="rounded-2xl bg-slate-100/70 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <Badge tone={v.tone} dot>{v.label}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{col.length}</span>
                </div>
                <div className="space-y-2.5">
                  {col.length === 0 && <p className="py-6 text-center text-xs text-slate-400">Sin tareas</p>}
                  {col.map((t) => {
                    const e = empById[t.empId]
                    return (
                      <TaskCard
                        key={t.id}
                        t={t}
                        today={today}
                        header={
                          <Link to={`/admin/empleados/${e.id}`} className="mb-2 flex items-center gap-2">
                            <Avatar emp={e} size={22} />
                            <span className="truncate text-xs font-semibold text-slate-600">{e.name}</span>
                          </Link>
                        }
                        actions={
                          <button onClick={() => { dispatch({ type: 'task/delete', id: t.id }); toast('Tarea eliminada') }} className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600">
                            <Trash2 size={12} /> Eliminar
                          </button>
                        }
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'analisis' && (
        <div className="grid gap-5 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader title="Horas por función" subtitle="Top 8 · últimos 7 días" />
            <div className="h-80 px-2 pb-3 pt-4">
              <ResponsiveContainer>
                <BarChart data={chart.fn} layout="vertical" margin={{ left: 8, right: 24 }}>
                  <CartesianGrid horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={150} tickLine={false} axisLine={false} />
                  <Tooltip {...tip} formatter={(v) => `${v} h`} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="horas" name="Horas" fill="#6366f1" radius={[0, 6, 6, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader title="Horas por sede" subtitle="Últimos 7 días" />
            <div className="h-52">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={chart.sede} dataKey="value" innerRadius={50} outerRadius={78} paddingAngle={2} stroke="none">
                    {chart.sede.map((s) => <Cell key={s.key} fill={SEDES[s.key].color} />)}
                  </Pie>
                  <Tooltip {...tip} formatter={(v) => `${v} h`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 px-5 pb-5 text-xs">
              {chart.sede.map((s) => (
                <div key={s.key} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2 rounded-full" style={{ background: SEDES[s.key].color }} />{SEDES[s.key].name}</span>
                  <b className="tabular">{s.value} h</b>
                </div>
              ))}
            </div>
          </Card>
          <Card className="xl:col-span-3">
            <CardHeader title="Horas por área" subtitle="Últimos 7 días" />
            <div className="h-64 px-2 pb-3 pt-4">
              <ResponsiveContainer>
                <BarChart data={chart.area} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tickFormatter={(v) => v.split(' ')[0]} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip {...tip} formatter={(v) => `${v} h`} cursor={{ fill: '#f8fafc' }} />
                  <Bar dataKey="horas" name="Horas" fill="#fb923c" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {assign && <AssignModal onClose={() => setAssign(false)} />}

      <Modal
        open={!!review}
        onClose={() => setReview(null)}
        title="Revisar actividad"
        subtitle={review ? `${empById[review.empId].name} · ${fmtDay(review.date)}` : ''}
        footer={review && review.status !== 'validada' && (
          <>
            <Button variant="secondary" icon={MessageSquareWarning} className="text-rose-600!" onClick={() => (comment.trim() ? doReview(review, 'observada', comment) : toast('Escribe la observación para el colaborador', 'error'))}>Observar</Button>
            <Button variant="success" icon={Check} onClick={() => doReview(review, 'validada', comment)}>Validar</Button>
          </>
        )}
      >
        {review && (
          <div className="space-y-4">
            <div className="-mx-5 -mt-3 border-b border-slate-100"><ActivityRow a={review} expanded /></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Sede</p><p className="font-semibold">{SEDES[review.sede].name}</p></div>
              <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Área</p><p className="font-semibold">{review.area}</p></div>
            </div>
            {review.status !== 'validada' && (
              <Field label="Observación (obligatoria para observar)">
                <textarea rows={2} className="input resize-none" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ej.: Adjunta la planilla firmada por el cliente." />
              </Field>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
