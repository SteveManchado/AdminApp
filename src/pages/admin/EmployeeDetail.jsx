import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Mail, Phone, BadgeCheck, CalendarDays, HeartPulse, PiggyBank, Landmark, Download, Clock3, AlarmClockOff, TrendingUp, Plus, X, MapPin } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, CardHeader, Field, Modal, Stat, Tabs, Empty, PRESENCE } from '../../components/ui'
import RequestItem from '../../components/RequestItem'
import { InfoGrid } from '../worker/Profile'
import { ATT_STATUS } from '../worker/Shift'
import { SHIFTS, SEDES } from '../../data/config'
import { ActivityRow, TaskCard } from '../../components/ActivityBits'
import { payslip, lastMonths, monthLabel } from '../../lib/payroll'
import { payslipPDF, certificatePDF } from '../../lib/pdf'
import { fmtDate, fmtDay, fmtTime, hm, money } from '../../lib/format'

export default function AdminEmployeeDetail() {
  const { id } = useParams()
  const { state, empById, presence, dispatch, toast } = useApp()
  const e = empById[id]
  const [tab, setTab] = useState('historial')
  const [edit, setEdit] = useState(false)
  const [form, setForm] = useState(null)
  const months = lastMonths(6).reverse()
  const slips = useMemo(() => (e ? months.map((m) => payslip(e, m, state)) : []), [e, state]) // eslint-disable-line
  if (!e) return <Empty title="Empleado no encontrado" />

  const reqs = state.requests.filter((q) => q.empId === e.id).sort((a, b) => b.createdAt - a.createdAt)
  const att = state.attendance.filter((a) => a.empId === e.id).sort((a, b) => (a.date < b.date ? 1 : -1))
  const last30 = att.slice(0, 30)
  const p = presence(e)

  const openEdit = () => {
    setForm({ salary: e.salary, shift: e.shift, position: e.position, contract: e.contract, vacationBalance: e.vacationBalance, sede: e.sede })
    setEdit(true)
  }
  const save = () => {
    const patch = {}
    Object.entries(form).forEach(([k, v]) => {
      const val = ['salary', 'vacationBalance'].includes(k) ? Number(v) : v
      if (val !== e[k]) patch[k] = val
    })
    if (Object.keys(patch).length) {
      dispatch({ type: 'employee/update', id: e.id, patch })
      toast('Cambios guardados')
    }
    setEdit(false)
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/empleados" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-ink"><ArrowLeft size={16} /> Empleados</Link>

      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar emp={e} size={68} />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-ink">{e.name}</h1>
              <Badge tone={PRESENCE[p].tone} dot>{PRESENCE[p].label}</Badge>
            </div>
            <p className="text-sm text-slate-500">{e.position} · {e.area} · {e.id}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="brand">{SHIFTS[e.shift].name}</Badge>
              <Badge>{e.contract}</Badge>
              <Badge tone="violet"><MapPin size={11} /> {SEDES[e.sede].short}</Badge>
              <Badge tone="emerald">{money(e.salary)}</Badge>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" icon={Download} onClick={() => certificatePDF(e)}>Certificado</Button>
            <Button icon={Pencil} onClick={openEdit}>Editar</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Horas (30 turnos)" value={hm(last30.reduce((s, a) => s + a.workedMins, 0))} icon={Clock3} />
        <Stat label="Llegadas tarde" value={last30.filter((a) => a.status === 'tarde').length} icon={AlarmClockOff} tone="amber" />
        <Stat label="Tiempo extra" value={hm(last30.reduce((s, a) => s + a.overtimeMins, 0))} icon={TrendingUp} tone="violet" />
        <Stat label="Vacaciones disp." value={`${e.vacationBalance} días`} icon={CalendarDays} tone="sky" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'historial', label: 'Histórico de permisos', count: reqs.length }, { value: 'actividades', label: 'Actividades' }, { value: 'asistencia', label: 'Asistencia' }, { value: 'nomina', label: 'Nómina' }, { value: 'datos', label: 'Datos' }]} />

      {tab === 'historial' && (
        <Card>
          <div className="divide-y divide-slate-100 py-2">
            {reqs.length === 0 && <Empty />}
            {reqs.map((q) => <RequestItem key={q.id} q={q} />)}
          </div>
        </Card>
      )}
      {tab === 'asistencia' && (
        <Card>
          <div className="divide-y divide-slate-100">
            {last30.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div>
                  <p className="text-sm font-semibold capitalize">{fmtDay(a.date)}</p>
                  <p className="tabular text-xs text-slate-500">{a.in ? `${fmtTime(a.in)} → ${fmtTime(a.out)} · descanso ${hm(a.breakMins)}` : 'Sin marcación'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular hidden text-sm font-bold sm:block">{a.workedMins ? hm(a.workedMins) : '—'}</span>
                  <Badge tone={ATT_STATUS[a.status].tone}>{ATT_STATUS[a.status].label}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {tab === 'nomina' && (
        <Card>
          <div className="divide-y divide-slate-100">
            {slips.map((s) => (
              <div key={s.period} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Nómina {monthLabel(s.period, 'long')}</p>
                  <p className="tabular text-xs text-slate-500">Devengado {money(s.totalEarnings)} · Deducciones {money(s.totalDeductions)}</p>
                </div>
                <p className="tabular text-sm font-bold">{money(s.net)}</p>
                <Button size="sm" variant="ghost" icon={Download} onClick={() => payslipPDF(s)} />
              </div>
            ))}
          </div>
        </Card>
      )}
      {tab === 'actividades' && <ActivitiesTab e={e} />}
      {tab === 'datos' && (
        <Card>
          <CardHeader title="Información del colaborador" />
          <InfoGrid items={[[BadgeCheck, 'Documento', `C.C. ${e.document}`], [Mail, 'Correo', e.email], [Phone, 'Celular', e.phone], [CalendarDays, 'Ingreso', fmtDate(e.hireDate)], [HeartPulse, 'EPS', e.eps], [PiggyBank, 'AFP', e.afp], [Landmark, 'Cuenta', `${e.bank} ${e.account}`]]} />
        </Card>
      )}

      <Modal open={edit} onClose={() => setEdit(false)} title="Editar colaborador" subtitle="Los cambios quedan en la auditoría." footer={<><Button variant="secondary" onClick={() => setEdit(false)}>Cancelar</Button><Button onClick={save}>Guardar cambios</Button></>}>
        {form && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cargo" className="sm:col-span-2"><input className="input" value={form.position} onChange={(ev) => setForm({ ...form, position: ev.target.value })} /></Field>
            <Field label="Salario básico (COP)"><input type="number" step="50000" className="input" value={form.salary} onChange={(ev) => setForm({ ...form, salary: ev.target.value })} /></Field>
            <Field label="Turno asignado">
              <select className="input" value={form.shift} onChange={(ev) => setForm({ ...form, shift: ev.target.value })}>
                {Object.values(SHIFTS).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.start}–{s.end})</option>)}
              </select>
            </Field>
            <Field label="Contrato">
              <select className="input" value={form.contract} onChange={(ev) => setForm({ ...form, contract: ev.target.value })}>
                {['Indefinido', 'Fijo 1 año', 'Obra o labor'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Días de vacaciones"><input type="number" className="input" value={form.vacationBalance} onChange={(ev) => setForm({ ...form, vacationBalance: ev.target.value })} /></Field>
            <Field label="Sede habitual" className="sm:col-span-2">
              <select className="input" value={form.sede} onChange={(ev) => setForm({ ...form, sede: ev.target.value })}>
                {Object.values(SEDES).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.kind}</option>)}
              </select>
            </Field>
            {Number(form.salary) !== e.salary && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 sm:col-span-2">
                Ajuste salarial: {money(e.salary)} → {money(form.salary)} ({(((form.salary - e.salary) / e.salary) * 100).toFixed(1)}%). Se reflejará en la próxima liquidación.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function ActivitiesTab({ e }) {
  const { state, dispatch, toast, today } = useApp()
  const [fn, setFn] = useState('')
  const acts = state.activities.filter((a) => a.empId === e.id).sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1))
  const tasks = state.tasks.filter((t) => t.empId === e.id)
  const add = (ev) => {
    ev.preventDefault()
    const v = fn.trim()
    if (!v || e.functions.includes(v)) return
    dispatch({ type: 'employee/update', id: e.id, patch: { functions: [...e.functions, v] } })
    toast('Función agregada')
    setFn('')
  }
  const remove = (v) => dispatch({ type: 'employee/update', id: e.id, patch: { functions: e.functions.filter((x) => x !== v) } })

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
      <div className="space-y-5">
        <Card>
          <CardHeader title="Funciones del cargo" subtitle="Base para que sustente su trabajo diario" />
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap gap-1.5">
              {e.functions.map((x) => (
                <span key={x} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-xs font-semibold text-brand-700">
                  {x}
                  <button onClick={() => remove(x)} className="rounded-full p-0.5 hover:bg-brand-100" aria-label={`Quitar ${x}`}><X size={12} /></button>
                </span>
              ))}
            </div>
            <form onSubmit={add} className="mt-3 flex gap-2">
              <input className="input" value={fn} onChange={(ev) => setFn(ev.target.value)} placeholder="Nueva función…" />
              <Button type="submit" icon={Plus} variant="soft">Agregar</Button>
            </form>
          </div>
        </Card>
        <Card>
          <CardHeader title="Tareas asignadas" />
          <div className="space-y-2.5 p-4 sm:p-5">
            {tasks.length === 0 && <p className="text-sm text-slate-500">Sin tareas asignadas.</p>}
            {tasks.map((t) => <TaskCard key={t.id} t={t} today={today} />)}
          </div>
        </Card>
      </div>
      <Card className="self-start">
        <CardHeader title="Actividades registradas" subtitle={`${acts.length} en total · ${hm(acts.reduce((s, a) => s + a.minutes, 0))}`} />
        <div className="mt-2 divide-y divide-slate-100 pb-2">
          {acts.length === 0 && <Empty title="Sin actividades" />}
          {acts.slice(0, 30).map((a) => <ActivityRow key={a.id} a={a} />)}
        </div>
      </Card>
    </div>
  )
}
