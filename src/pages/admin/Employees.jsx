import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, UserPlus, ChevronRight } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, Field, Modal, PageHeader, PRESENCE } from '../../components/ui'
import { SHIFTS, AREA_FUNCTIONS } from '../../data/config'
import { money, todayISO } from '../../lib/format'

export default function AdminEmployees() {
  const { state, presence, dispatch, toast } = useApp()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [area, setArea] = useState('todas')
  const [shift, setShift] = useState('todos')
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ name: '', document: '', position: '', area: 'Operaciones', shift: 'A', salary: 1700000, contract: 'Fijo 1 año' })
  const areas = [...new Set(state.employees.map((e) => e.area))]
  const list = state.employees.filter((e) => (area === 'todas' || e.area === area) && (shift === 'todos' || e.shift === shift) && `${e.name} ${e.position} ${e.document}`.toLowerCase().includes(q.toLowerCase()))
  const payroll = list.reduce((s, e) => s + e.salary, 0)

  const create = (ev) => {
    ev.preventDefault()
    const id = `E${String(state.employees.length + 1).padStart(3, '0')}`
    const first = f.name.split(' ')[0].toLowerCase()
    dispatch({ type: 'employee/add', employee: { ...f, id, salary: Number(f.salary), sede: ['Operaciones', 'Logística'].includes(f.area) ? 'MTV' : 'C100', functions: [...AREA_FUNCTIONS[f.area]], email: `${first}@andinalogistica.co`, phone: '300 000 0000', hireDate: todayISO(), eps: 'Sura', afp: 'Porvenir', bank: 'Bancolombia', account: '***0000', color: '#14b8a6', vacationBalance: 0, status: 'activo', role: 'worker' } })
    toast(`${f.name} fue registrado(a)`)
    setAdd(false)
    navigate(`/admin/empleados/${id}`)
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <div className="space-y-5">
      <PageHeader title="Empleados" subtitle={`${state.employees.length} colaboradores · nómina básica ${money(payroll)} (filtro actual)`} actions={<Button icon={UserPlus} onClick={() => setAdd(true)}>Nuevo empleado</Button>} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Nombre, cargo o documento…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input sm:w-48" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="todas">Todas las áreas</option>
          {areas.map((a) => <option key={a}>{a}</option>)}
        </select>
        <select className="input sm:w-48" value={shift} onChange={(e) => setShift(e.target.value)}>
          <option value="todos">Todos los turnos</option>
          {Object.values(SHIFTS).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
              <tr>{[['Colaborador'], ['Área', 'hidden xl:table-cell'], ['Turno'], ['Contrato', 'hidden 2xl:table-cell'], ['Salario'], ['Hoy'], ['']].map(([h, c]) => <th key={h} className={`whitespace-nowrap px-4 py-3 ${c || ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((e) => {
                const p = presence(e)
                return (
                  <tr key={e.id} onClick={() => navigate(`/admin/empleados/${e.id}`)} className="cursor-pointer hover:bg-slate-50/60">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar emp={e} size={34} /><div className="min-w-0"><p className="whitespace-nowrap font-semibold">{e.name}</p><p className="whitespace-nowrap text-xs text-slate-500">{e.position} <span className="xl:hidden">· {e.area}</span></p></div></div></td>
                    <td className="hidden px-4 py-3 xl:table-cell">{e.area}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className="h-2 w-2 rounded-full" style={{ background: SHIFTS[e.shift].color }} />{SHIFTS[e.shift].name}</span></td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-slate-500 2xl:table-cell">{e.contract}</td>
                    <td className="tabular whitespace-nowrap px-4 py-3 font-semibold">{money(e.salary)}</td>
                    <td className="px-4 py-3"><Badge tone={PRESENCE[p].tone} dot>{PRESENCE[p].label}</Badge></td>
                    <td className="px-4 py-3 text-slate-300"><ChevronRight size={16} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {list.map((e) => (
            <Link key={e.id} to={`/admin/empleados/${e.id}`} className="flex items-center gap-3 px-4 py-3">
              <Avatar emp={e} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{e.name}</p>
                <p className="truncate text-xs text-slate-500">{e.position} · {SHIFTS[e.shift].name}</p>
              </div>
              <ChevronRight size={16} className="text-slate-300" />
            </Link>
          ))}
        </div>
      </Card>

      <Modal open={add} onClose={() => setAdd(false)} title="Nuevo empleado" footer={<><Button variant="secondary" onClick={() => setAdd(false)}>Cancelar</Button><Button type="submit" form="emp-form">Registrar</Button></>}>
        <form id="emp-form" onSubmit={create} className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre completo" className="sm:col-span-2"><input required className="input" value={f.name} onChange={set('name')} /></Field>
          <Field label="Documento"><input required className="input" value={f.document} onChange={set('document')} /></Field>
          <Field label="Cargo"><input required className="input" value={f.position} onChange={set('position')} /></Field>
          <Field label="Área"><select className="input" value={f.area} onChange={set('area')}>{areas.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Turno"><select className="input" value={f.shift} onChange={set('shift')}>{Object.values(SHIFTS).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Salario (COP)"><input type="number" step="50000" className="input" value={f.salary} onChange={set('salary')} /></Field>
          <Field label="Contrato"><select className="input" value={f.contract} onChange={set('contract')}>{['Indefinido', 'Fijo 1 año', 'Obra o labor'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        </form>
      </Modal>
    </div>
  )
}
