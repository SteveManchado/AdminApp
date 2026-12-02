import { money } from '../lib/format'
import { monthLabel } from '../lib/payroll'
import { LogoMark } from './Logo'
import { CLIENT_COMPANY } from '../data/config'

export default function PayslipView({ slip }) {
  const Row = ({ r, neg }) => (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <span className="text-slate-700">
        {r.concept} {r.qty && <span className="text-xs text-slate-400">· {r.qty}</span>}
      </span>
      <span className={`tabular font-semibold ${neg ? 'text-rose-600' : 'text-ink'}`}>{neg ? '−' : ''}{money(r.value)}</span>
    </div>
  )
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl bg-[#1e1b4b] p-4 text-white">
        <LogoMark className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{CLIENT_COMPANY.name}</p>
          <p className="text-xs text-indigo-200">Periodo {monthLabel(slip.period, 'long')}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Empleado</p><p className="font-bold">{slip.emp.name}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Cargo</p><p className="font-bold">{slip.emp.position}</p></div>
      </div>
      <div>
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-emerald-600">Devengados</p>
        <div className="divide-y divide-slate-100">{slip.earnings.map((r) => <Row key={r.concept} r={r} />)}</div>
      </div>
      <div>
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-rose-600">Deducciones</p>
        <div className="divide-y divide-slate-100">{slip.deductions.map((r) => <Row key={r.concept + r.qty} r={r} neg />)}</div>
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-brand-600 p-4 text-white">
        <span className="text-sm font-semibold">Neto a pagar</span>
        <span className="tabular text-xl font-extrabold">{money(slip.net)}</span>
      </div>
    </div>
  )
}
