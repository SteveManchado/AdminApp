import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts'
import { ArrowDownRight, ArrowUpRight, Landmark, HandCoins, CalendarX2, PiggyBank, Plus } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Button, Card, CardHeader, PageHeader, Progress, Stat, StatusBadge, Tabs } from '../../components/ui'
import { lastMonths, monthLabel, monthSummary } from '../../lib/payroll'
import { money, moneyShort, fmtDate } from '../../lib/format'

const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 } }
const AREA_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#f97316']

export default function AdminFinance() {
  const { state, empById, dispatch, toast } = useApp()
  const months = lastMonths(6)
  const [mk, setMk] = useState(months[months.length - 2])
  const [tab, setTab] = useState('prestamos')
  const summaries = useMemo(() => months.map((m) => monthSummary(m, state)), [state]) // eslint-disable-line
  const s = summaries.find((x) => x.mk === mk)

  const flow = summaries.map((x) => ({
    mes: monthLabel(x.mk),
    'Nómina neta': -Math.round(x.net / 1e6),
    'Aportes y prestaciones': -Math.round((x.employer + x.socialSecurity) / 1e6),
    'Desembolsos préstamos': -Math.round(x.disbursed / 1e6),
    'Recaudo préstamos': Math.round(x.loanRepayments / 1e6),
    'Descuentos licencias': Math.round(x.leaves / 1e6),
  }))
  const outTotal = s.net + s.employer + s.socialSecurity + s.disbursed
  const inTotal = s.loanRepayments + s.leaves

  const byArea = Object.values(
    s.slips.reduce((acc, p) => {
      const a = p.emp.area
      acc[a] ??= { name: a, value: 0 }
      acc[a].value += p.totalEarnings + p.employerCost
      return acc
    }, {}),
  ).sort((a, b) => b.value - a.value)

  const loans = [...state.loans].sort((a, b) => (a.status === b.status ? b.amount - a.amount : a.status === 'activo' ? -1 : 1))
  const portfolio = loans.filter((l) => l.status === 'activo').reduce((t, l) => t + (l.amount - l.paid * l.installmentValue), 0)
  const leaves = s.slips.flatMap((p) => p.deductions.filter((d) => d.kind === 'licencia').map((d) => ({ emp: p.emp, ...d })))
  const loanDeds = s.slips.flatMap((p) => p.deductions.filter((d) => d.kind === 'prestamo').map((d) => ({ emp: p.emp, ...d })))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financiero"
        subtitle="Flujo de dinero de nómina, préstamos y descuentos."
        actions={
          <select className="input w-auto" value={mk} onChange={(e) => setMk(e.target.value)}>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m, 'long')}</option>)}
          </select>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="relative overflow-hidden p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600"><ArrowUpRight size={16} /> SALE DE LA EMPRESA</div>
          <p className="tabular mt-2 text-2xl font-extrabold sm:text-3xl">{money(outTotal)}</p>
          <div className="mt-4 space-y-2 text-xs">
            {[['Nómina neta', s.net], ['Aportes, parafiscales y prestaciones', s.employer + s.socialSecurity], ['Desembolsos de préstamos', s.disbursed]].map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between"><span className="text-slate-500">{k}</span><b className="tabular">{money(v)}</b></div>
                <Progress value={(v / outTotal) * 100} tone="bg-rose-400" className="mt-1 h-1.5" />
              </div>
            ))}
          </div>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600"><ArrowDownRight size={16} /> RECUPERA / AHORRA</div>
          <p className="tabular mt-2 text-2xl font-extrabold sm:text-3xl">{money(inTotal)}</p>
          <div className="mt-4 space-y-2 text-xs">
            {[['Recaudo de cuotas de préstamos', s.loanRepayments], ['Descuentos por licencias no remuneradas', s.leaves]].map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between"><span className="text-slate-500">{k}</span><b className="tabular">{money(v)}</b></div>
                <Progress value={(v / (inTotal || 1)) * 100} tone="bg-emerald-400" className="mt-1 h-1.5" />
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500">Cartera vigente de préstamos: <b className="text-ink">{money(portfolio)}</b></p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Costo total empleador" value={moneyShort(s.gross + s.employer)} icon={Landmark} />
        <Stat label="Horas extra y recargos" value={moneyShort(s.extras)} icon={PiggyBank} tone="amber" />
        <Stat label="Préstamos activos" value={state.loans.filter((l) => l.status === 'activo').length} hint={moneyShort(portfolio) + ' en cartera'} icon={HandCoins} tone="emerald" />
        <Stat label="Descuentos licencias" value={moneyShort(s.leaves)} hint={`${leaves.length} colaborador(es)`} icon={CalendarX2} tone="rose" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Flujo mensual" subtitle="Millones COP · salidas (−) y recuperaciones (+)" />
          <div className="h-80 px-2 pb-3 pt-4">
            <ResponsiveContainer>
              <BarChart data={flow} stackOffset="sign" margin={{ left: -14, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="mes" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip {...tip} formatter={(v) => `$${Math.abs(v)} M`} cursor={{ fill: '#f8fafc' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Nómina neta" stackId="s" fill="#6366f1" maxBarSize={38} />
                <Bar dataKey="Aportes y prestaciones" stackId="s" fill="#a5b4fc" />
                <Bar dataKey="Desembolsos préstamos" stackId="s" fill="#fb923c" />
                <Bar dataKey="Recaudo préstamos" stackId="s" fill="#10b981" />
                <Bar dataKey="Descuentos licencias" stackId="s" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Costo por área" subtitle={monthLabel(mk, 'long')} />
          <div className="h-48">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byArea} dataKey="value" innerRadius={48} outerRadius={76} paddingAngle={2} stroke="none">
                  {byArea.map((a, i) => <Cell key={a.name} fill={AREA_COLORS[i % AREA_COLORS.length]} />)}
                </Pie>
                <Tooltip {...tip} formatter={(v) => money(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 px-5 pb-5 text-xs">
            {byArea.map((a, i) => (
              <div key={a.name} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2 rounded-full" style={{ background: AREA_COLORS[i % AREA_COLORS.length] }} />{a.name}</span>
                <b className="tabular">{moneyShort(a.value)}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'prestamos', label: 'Cartera de préstamos' }, { value: 'cuotas', label: `Cuotas del mes (${loanDeds.length})` }, { value: 'licencias', label: `Licencias no remuneradas (${leaves.length})` }]} />

      {tab === 'prestamos' && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {loans.map((l) => {
            const e = empById[l.empId]
            const bal = l.amount - l.paid * l.installmentValue
            return (
              <Card key={l.id} className="p-4">
                <div className="flex items-center gap-3">
                  <Avatar emp={e} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{e.name}</p>
                    <p className="text-xs text-slate-500">Desde {fmtDate(l.startDate)}</p>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-500">Monto</p><p className="tabular font-bold">{moneyShort(l.amount)}</p></div>
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-500">Cuota</p><p className="tabular font-bold">{moneyShort(l.installmentValue)}</p></div>
                  <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-500">Saldo</p><p className="tabular font-bold">{moneyShort(bal)}</p></div>
                </div>
                <Progress value={(l.paid / l.installments) * 100} tone="bg-emerald-500" className="mt-3" />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-500">{l.paid}/{l.installments} cuotas</span>
                  {l.status === 'activo' && <Button size="sm" variant="soft" icon={Plus} onClick={() => { dispatch({ type: 'loan/pay', id: l.id }); toast('Abono registrado') }}>Abono</Button>}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {tab !== 'prestamos' && (
        <Card>
          <div className="divide-y divide-slate-100">
            {(tab === 'cuotas' ? loanDeds : leaves).map((d, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <Avatar emp={d.emp} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{d.emp.name}</p>
                  <p className="text-xs text-slate-500">{d.concept} · {d.qty}</p>
                </div>
                <p className="tabular text-sm font-bold text-emerald-600">+{money(d.value)}</p>
              </div>
            ))}
            {(tab === 'cuotas' ? loanDeds : leaves).length === 0 && <p className="p-6 text-center text-sm text-slate-500">Sin registros en {monthLabel(mk, 'long')}.</p>}
          </div>
        </Card>
      )}
    </div>
  )
}
