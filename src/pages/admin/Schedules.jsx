import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { useApp } from '../../store/AppStore'
import { Avatar, Card, CardHeader, PageHeader } from '../../components/ui'
import { SHIFTS, DAY_NAMES } from '../../data/config'
import { cx } from '../../lib/format'

const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 } }

export default function AdminSchedules() {
  const { state, dispatch, toast } = useApp()
  const [area, setArea] = useState('todas')
  const areas = [...new Set(state.employees.map((e) => e.area))]
  const emps = state.employees.filter((e) => area === 'todas' || e.area === area)
  const order = [1, 2, 3, 4, 5, 6, 0]

  const coverage = order.map((d) => {
    const row = { dia: DAY_NAMES[d] }
    Object.values(SHIFTS).forEach((s) => {
      row[s.id] = emps.filter((e) => e.shift === s.id && s.days.includes(d)).length
    })
    return row
  })

  const reassign = (e, shift) => {
    dispatch({ type: 'employee/update', id: e.id, patch: { shift } })
    toast(`${e.name.split(' ')[0]} pasa a ${SHIFTS[shift].name}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Horarios y turnos"
        subtitle="Asigna turnos y verifica la cobertura semanal."
        actions={
          <select className="input w-auto" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="todas">Todas las áreas</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        }
      />

      <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 xl:grid-cols-5">
        {Object.values(SHIFTS).map((s) => (
          <Card key={s.id} className="min-w-[11rem] p-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
              <p className="text-xs font-bold">{s.name}</p>
            </div>
            <p className="tabular mt-2 text-lg font-extrabold">{s.start} – {s.end}</p>
            <p className="text-xs text-slate-500">{s.days.map((d) => DAY_NAMES[d]).join(' · ')}</p>
            <p className="mt-2 text-xs font-semibold text-brand-600">{emps.filter((e) => e.shift === s.id).length} personas</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Cobertura semanal" subtitle="Personas programadas por día y turno" />
        <div className="h-64 px-2 pb-3 pt-4">
          <ResponsiveContainer>
            <BarChart data={coverage} margin={{ left: -20, right: 8 }}>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="dia" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip {...tip} cursor={{ fill: '#f8fafc' }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              {Object.values(SHIFTS).map((s, i, arr) => <Bar key={s.id} dataKey={s.id} name={s.name} stackId="c" fill={s.color} maxBarSize={40} radius={i === arr.length - 1 ? [6, 6, 0, 0] : 0} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <CardHeader title="Asignación semanal" subtitle="Cambia el turno de un colaborador y la cobertura se actualiza al instante" />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
              <tr>
                <th className="sticky left-0 bg-slate-50 px-4 py-2.5 text-left">Colaborador</th>
                <th className="px-3 py-2.5 text-left">Turno</th>
                {order.map((d) => <th key={d} className="px-2 py-2.5 text-center">{DAY_NAMES[d]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {emps.map((e) => {
                const s = SHIFTS[e.shift]
                return (
                  <tr key={e.id}>
                    <td className="sticky left-0 bg-white px-4 py-2"><div className="flex items-center gap-2"><Avatar emp={e} size={28} /><span className="whitespace-nowrap font-semibold">{e.name.split(' ').slice(0, 2).join(' ')}</span></div></td>
                    <td className="px-3 py-2">
                      <select className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold" value={e.shift} onChange={(ev) => reassign(e, ev.target.value)}>
                        {Object.values(SHIFTS).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                      </select>
                    </td>
                    {order.map((d) => {
                      const on = s.days.includes(d)
                      return (
                        <td key={d} className="px-1.5 py-2 text-center">
                          <span className={cx('inline-block w-full rounded-md px-1 py-1 text-[10px] font-bold', on ? 'text-white' : 'bg-slate-50 text-slate-300')} style={on ? { background: s.color } : undefined}>
                            {on ? `${s.start}` : 'Libre'}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
