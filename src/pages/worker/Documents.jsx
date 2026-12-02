import { useMemo, useState } from 'react'
import { Download, Eye, FileText, Receipt, FilePlus2, FileBadge, Landmark, Palmtree } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Button, Card, CardHeader, Field, Modal, PageHeader, StatusBadge, Empty } from '../../components/ui'
import PayslipView from '../../components/PayslipView'
import { payslip, lastMonths, monthLabel } from '../../lib/payroll'
import { payslipPDF, certificatePDF } from '../../lib/pdf'
import { DOC_TYPES } from '../../data/config'
import { money, fmtDate } from '../../lib/format'

export default function WorkerDocuments() {
  const { me, state, dispatch, toast } = useApp()
  const [preview, setPreview] = useState(null)
  const [cert, setCert] = useState(false)
  const [other, setOther] = useState(null)
  const [to, setTo] = useState('A quien interese')
  const [withSalary, setWithSalary] = useState(true)
  const months = lastMonths(6).slice(0, -1).reverse()
  const slips = useMemo(() => months.map((mk) => payslip(me, mk, state)), [me, state]) // eslint-disable-line
  const myDocs = state.documents.filter((d) => d.empId === me.id).sort((a, b) => b.createdAt - a.createdAt)

  const generateCert = () => {
    certificatePDF(me, to, withSalary)
    dispatch({ type: 'doc/create', data: { empId: me.id, type: 'certificado', status: 'emitido', addressedTo: to } })
    toast('Certificado generado y descargado')
    setCert(false)
  }
  const requestOther = () => {
    dispatch({ type: 'doc/create', data: { empId: me.id, type: other } })
    toast('Solicitud enviada a Talento Humano')
    setOther(null)
  }

  const cards = [
    { title: 'Certificado laboral', text: 'Descarga inmediata en PDF', icon: FileText, tone: 'bg-brand-50 text-brand-600', onClick: () => setCert(true) },
    { title: 'Ingresos y retenciones', text: 'Lo emite Talento Humano', icon: Landmark, tone: 'bg-amber-50 text-amber-600', onClick: () => setOther('ingresos') },
    { title: 'Carta de cesantías', text: 'Para retiro parcial', icon: FileBadge, tone: 'bg-emerald-50 text-emerald-600', onClick: () => setOther('cesantias') },
    { title: 'Constancia de vacaciones', text: 'Periodos disfrutados', icon: Palmtree, tone: 'bg-sky-50 text-sky-600', onClick: () => setOther('vacaciones_cert') },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Documentos" subtitle="Certificados y desprendibles de pago al instante." />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <button key={c.title} onClick={c.onClick} className="group rounded-2xl border border-slate-200/70 bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-brand-200">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${c.tone}`}>
              <c.icon size={19} />
            </span>
            <p className="mt-3 text-sm font-bold text-ink">{c.title}</p>
            <p className="text-xs text-slate-500">{c.text}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Desprendibles de pago" subtitle="Últimos 5 periodos" icon={Receipt} />
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {slips.map((s) => (
              <div key={s.period} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-center">
                  <span className="text-[10px] font-bold uppercase leading-none text-slate-500">{monthLabel(s.period)}</span>
                  <span className="text-[10px] font-semibold leading-none text-slate-400">{s.period.slice(0, 4)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Nómina {monthLabel(s.period, 'long')}</p>
                  <p className="tabular text-xs text-slate-500">Neto {money(s.net)}</p>
                </div>
                <Button size="sm" variant="ghost" icon={Eye} onClick={() => setPreview(s)}><span className="hidden sm:inline">Ver</span></Button>
                <Button size="sm" variant="soft" icon={Download} onClick={() => { payslipPDF(s); toast('Desprendible descargado') }}><span className="hidden sm:inline">PDF</span></Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="self-start">
          <CardHeader title="Historial de solicitudes" icon={FilePlus2} />
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {myDocs.length === 0 && <Empty title="Sin documentos solicitados" />}
            {myDocs.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{DOC_TYPES[d.type]}</p>
                  <p className="text-xs text-slate-500">{fmtDate(new Date(d.createdAt))}</p>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Desprendible de pago" footer={preview && <Button icon={Download} onClick={() => payslipPDF(preview)}>Descargar PDF</Button>}>
        {preview && <PayslipView slip={preview} />}
      </Modal>

      <Modal open={cert} onClose={() => setCert(false)} title="Certificado laboral" subtitle="Se genera al instante con firma digital de Talento Humano." footer={<><Button variant="secondary" onClick={() => setCert(false)}>Cancelar</Button><Button icon={Download} onClick={generateCert}>Generar PDF</Button></>}>
        <div className="space-y-4">
          <Field label="Dirigido a"><input className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
            <span className="text-sm">Incluir salario</span>
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={withSalary} onChange={(e) => setWithSalary(e.target.checked)} />
          </label>
        </div>
      </Modal>

      <Modal open={!!other} onClose={() => setOther(null)} title={other ? DOC_TYPES[other] : ''} subtitle="Talento Humano lo emitirá en máximo 2 días hábiles." footer={<><Button variant="secondary" onClick={() => setOther(null)}>Cancelar</Button><Button onClick={requestOther}>Solicitar</Button></>}>
        <p className="text-sm text-slate-600">Recibirás una notificación cuando el documento esté disponible para descarga.</p>
      </Modal>
    </div>
  )
}
