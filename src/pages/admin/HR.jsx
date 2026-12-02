import { useMemo, useState } from 'react'
import { Download, Eye, FileCheck2, PlayCircle, Search, CalendarX2, Timer, HandCoins } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Modal, PageHeader, StatusBadge, Tabs, Stat } from '../../components/ui'
import PayslipView from '../../components/PayslipView'
import { DOC_TYPES } from '../../data/config'
import { payslip, lastMonths, monthLabel } from '../../lib/payroll'
import { payslipPDF, certificatePDF } from '../../lib/pdf'
import { fmtDate, money } from '../../lib/format'

export default function AdminHR() {
  const { state, empById, dispatch, toast } = useApp()
  const [tab, setTab] = useState('documentos')
  const months = lastMonths(6).reverse()
  const [mk, setMk] = useState(months[0])
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState(null)
  const [running, setRunning] = useState(false)

  const docs = [...state.documents].sort((a, b) => (a.status === b.status ? b.createdAt - a.createdAt : a.status === 'pendiente' ? -1 : 1))
  const slips = useMemo(() => state.employees.map((e) => payslip(e, mk, state)), [state, mk])
  const shown = slips.filter((s) => s.emp.name.toLowerCase().includes(q.toLowerCase()))
  const totals = slips.reduce((t, s) => ({ gross: t.gross + s.totalEarnings, ded: t.ded + s.totalDeductions, net: t.net + s.net }), { gross: 0, ded: 0, net: 0 })

  const novelties = state.requests.filter((r) => r.status === 'aprobada' && ((r.type === 'horas_extra' && r.date?.startsWith(mk)) || (r.type === 'licencia' && (r.from.startsWith(mk) || r.to.startsWith(mk))) || (r.type === 'prestamo' && new Date(r.createdAt).toISOString().startsWith(mk))))

  const issue = (d) => {
    const e = empById[d.empId]
    if (d.type === 'certificado') certificatePDF(e, d.addressedTo || 'A quien interese')
    if (d.type === 'desprendible') payslipPDF(payslip(e, d.period || mk, state))
    dispatch({ type: 'doc/issue', id: d.id })
    toast(`Documento emitido para ${e.name.split(' ')[0]}`)
  }
  const runPayroll = () => {
    setRunning(true)
    setTimeout(() => {
      setRunning(false)
      toast(`Nómina de ${monthLabel(mk, 'long')} liquidada: ${slips.length} desprendibles generados`)
    }, 1400)
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Talento Humano" subtitle="Documentos, liquidación de nómina y novedades del periodo." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'documentos', label: 'Documentos', count: state.documents.filter((d) => d.status === 'pendiente').length }, { value: 'nomina', label: 'Liquidación de nómina' }, { value: 'novedades', label: 'Novedades' }]} />

      {tab === 'documentos' && (
        <Card>
          <CardHeader title="Solicitudes de documentos" subtitle="Emite certificados y constancias con un clic" icon={FileCheck2} />
          <div className="mt-3 divide-y divide-slate-100 pb-2">
            {docs.map((d) => {
              const e = empById[d.empId]
              return (
                <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-5">
                  <Avatar emp={e} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{DOC_TYPES[d.type]}</p>
                    <p className="truncate text-xs text-slate-500">{e.name} · {fmtDate(new Date(d.createdAt))}{d.addressedTo ? ` · ${d.addressedTo}` : ''}</p>
                  </div>
                  <StatusBadge status={d.status} />
                  {d.status === 'pendiente' ? (
                    <Button size="sm" icon={FileCheck2} onClick={() => issue(d)} className="w-full sm:w-auto">Emitir</Button>
                  ) : (
                    ['certificado', 'desprendible'].includes(d.type) && <Button size="sm" variant="ghost" icon={Download} onClick={() => (d.type === 'certificado' ? certificatePDF(e, d.addressedTo || 'A quien interese') : payslipPDF(payslip(e, d.period, state)))}>PDF</Button>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {tab === 'nomina' && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select className="input sm:w-56" value={mk} onChange={(e) => setMk(e.target.value)}>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m, 'long')}</option>)}
            </select>
            <Button icon={PlayCircle} onClick={runPayroll} disabled={running} className="sm:ml-auto">{running ? 'Liquidando…' : 'Liquidar nómina'}</Button>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Colaboradores" value={slips.length} />
            <Stat label="Total devengado" value={money(totals.gross)} tone="emerald" />
            <Stat label="Total deducciones" value={money(totals.ded)} tone="rose" />
            <Stat label="Neto a dispersar" value={money(totals.net)} tone="violet" />
          </div>
          <Card>
            <div className="p-4 sm:p-5">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input pl-9" placeholder="Buscar colaborador…" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-y border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
                  <tr>{['Colaborador', 'Básico', 'Extras', 'Devengado', 'Deducciones', 'Neto', ''].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.map((s) => (
                    <tr key={s.emp.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5"><div className="flex items-center gap-2"><Avatar emp={s.emp} size={28} /><div><p className="whitespace-nowrap font-semibold">{s.emp.name.split(' ').slice(0, 2).join(' ')}</p><p className="text-[11px] text-slate-400">{s.emp.position}</p></div></div></td>
                      <td className="tabular px-4 py-2.5">{money(s.emp.salary)}</td>
                      <td className="tabular px-4 py-2.5">{money(s.earnings.filter((x) => /Extra|Recargo/.test(x.concept)).reduce((a, x) => a + x.value, 0))}</td>
                      <td className="tabular px-4 py-2.5">{money(s.totalEarnings)}</td>
                      <td className="tabular px-4 py-2.5 text-rose-600">−{money(s.totalDeductions)}</td>
                      <td className="tabular px-4 py-2.5 font-bold">{money(s.net)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <Button size="sm" variant="ghost" icon={Eye} onClick={() => setPreview(s)} />
                        <Button size="sm" variant="ghost" icon={Download} onClick={() => payslipPDF(s)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-slate-100 md:hidden">
              {shown.map((s) => (
                <button key={s.emp.id} onClick={() => setPreview(s)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <Avatar emp={s.emp} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.emp.name}</p>
                    <p className="text-xs text-slate-500">Deducciones −{money(s.totalDeductions)}</p>
                  </div>
                  <p className="tabular text-sm font-bold">{money(s.net)}</p>
                </button>
              ))}
            </div>
          </Card>
        </>
      )}

      {tab === 'novedades' && (
        <>
          <select className="input sm:w-56" value={mk} onChange={(e) => setMk(e.target.value)}>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m, 'long')}</option>)}
          </select>
          <Card>
            <CardHeader title={`Novedades de nómina · ${monthLabel(mk, 'long')}`} subtitle="Eventos aprobados que afectan la liquidación" />
            <div className="mt-3 divide-y divide-slate-100 pb-2">
              {novelties.length === 0 && <Empty title="Sin novedades en el periodo" />}
              {novelties.map((n) => {
                const e = empById[n.empId]
                const Icon = { horas_extra: Timer, licencia: CalendarX2, prestamo: HandCoins }[n.type]
                const label = n.type === 'horas_extra' ? `${n.hours} h extra ${n.extraType}` : n.type === 'licencia' ? `Licencia no remunerada · ${n.days ? `${n.days} día(s)` : `${n.hours} h`}` : `Desembolso préstamo ${money(n.amount)}`
                return (
                  <div key={n.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <Avatar emp={e} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{e.name}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-slate-500"><Icon size={12} /> {label}</p>
                    </div>
                    <Badge tone={n.type === 'licencia' ? 'rose' : n.type === 'prestamo' ? 'emerald' : 'amber'}>{n.type === 'licencia' ? 'Descuento' : n.type === 'prestamo' ? 'Préstamo' : 'Devengo'}</Badge>
                  </div>
                )
              })}
            </div>
          </Card>
        </>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Desprendible de pago" footer={preview && <Button icon={Download} onClick={() => payslipPDF(preview)}>Descargar PDF</Button>}>
        {preview && <PayslipView slip={preview} />}
      </Modal>
    </div>
  )
}
