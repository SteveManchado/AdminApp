import { useRef, useState } from 'react'
import { Palmtree, CalendarClock, CalendarX2, Timer, HandCoins, Paperclip, LogOut, Undo2, HelpCircle } from 'lucide-react'
import { Button, Field, Modal } from './ui'
import { EvidenceChip } from './ActivityForm'
import { useApp } from '../store/AppStore'
import { daysBetween, money, cx, hm } from '../lib/format'
import { PAYROLL, SHIFTS } from '../data/config'

const TYPES = [
  { id: 'vacaciones', label: 'Vacaciones', icon: Palmtree, tone: 'text-sky-600 bg-sky-50' },
  { id: 'permiso', label: 'Permiso', icon: CalendarClock, tone: 'text-violet-600 bg-violet-50' },
  { id: 'licencia', label: 'Licencia no remunerada', icon: CalendarX2, tone: 'text-rose-600 bg-rose-50' },
  { id: 'horas_extra', label: 'Horas extra', icon: Timer, tone: 'text-amber-600 bg-amber-50' },
  { id: 'prestamo', label: 'Préstamo', icon: HandCoins, tone: 'text-emerald-600 bg-emerald-50' },
]

const SUPPORT_HINT = {
  vacaciones: 'Opcional: tiquetes, reservas o acuerdo con tu líder.',
  permiso: 'Ej.: orden de cita médica, citación, constancia del trámite.',
  licencia: 'Ej.: carta de solicitud o soporte del motivo.',
  horas_extra: 'Ej.: correo de autorización, planilla firmada.',
  prestamo: 'Ej.: cotización, recibo o documento del destino del préstamo.',
}

const toMins = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export default function RequestForm({ open, onClose, initialType = 'vacaciones' }) {
  const { me, dispatch, toast, today } = useApp()
  const fileRef = useRef(null)
  const shift = SHIFTS[me.shift]
  const [type, setType] = useState(initialType)
  const [f, setF] = useState({ from: today, to: today, hours: 2, date: today, extraType: 'diurna', amount: 2000000, installments: 12, reason: '', leaveMode: 'dias', startTime: '10:00', endTime: '12:00', returns: true, evidence: [] })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const days = f.from && f.to && f.to >= f.from ? daysBetween(f.from, f.to) : 0

  // Duración de permisos por horas: hasta la hora de regreso o hasta el fin del turno
  const until = f.returns === true ? f.endTime : shift.end
  let durMins = toMins(until) - toMins(f.startTime)
  if (durMins < 0) durMins += 24 * 60
  const byHours = type === 'permiso' || (type === 'licencia' && f.leaveMode === 'horas')

  const addFiles = (e) => {
    setF({ ...f, evidence: [...f.evidence, ...[...e.target.files].map((x) => ({ name: x.name, size: x.size }))].slice(0, 6) })
    e.target.value = ''
  }

  const submit = (e) => {
    e.preventDefault()
    let data = { empId: me.id, type, reason: f.reason || 'Sin observaciones', evidence: f.evidence }
    const timed = { from: f.from, to: f.from, startTime: f.startTime, endTime: f.returns === 'unknown' ? null : until, returns: f.returns, hours: +(durMins / 60).toFixed(1) }
    if (type === 'vacaciones' || (type === 'licencia' && f.leaveMode === 'dias')) data = { ...data, from: f.from, to: f.to, days }
    if (type === 'licencia' && f.leaveMode === 'horas') data = { ...data, ...timed, days: 0 }
    if (type === 'permiso') data = { ...data, ...timed, days: 1 }
    if (type === 'horas_extra') data = { ...data, date: f.date, hours: Number(f.hours), extraType: f.extraType }
    if (type === 'prestamo') data = { ...data, amount: Number(f.amount), installments: Number(f.installments) }
    dispatch({ type: 'request/create', data })
    toast('Solicitud enviada a Talento Humano')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva solicitud"
      subtitle="Tu jefe directo y Talento Humano recibirán la notificación."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="req-form">Enviar solicitud</Button>
        </>
      }
    >
      <form id="req-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TYPES.map((t) => (
            <button key={t.id} type="button" onClick={() => setType(t.id)} className={cx('flex flex-col items-start gap-2 rounded-2xl border p-3 text-left text-xs font-semibold transition', type === t.id ? 'border-brand-400 ring-4 ring-brand-100' : 'border-slate-200 hover:border-slate-300')}>
              <span className={cx('grid h-8 w-8 place-items-center rounded-lg', t.tone)}>
                <t.icon size={16} />
              </span>
              {t.label}
            </button>
          ))}
        </div>

        {type === 'licencia' && (
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {[['dias', 'Por días'], ['horas', 'Por horas']].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setF({ ...f, leaveMode: v })} className={cx('rounded-lg py-2 text-xs font-semibold transition', f.leaveMode === v ? 'bg-white text-ink shadow-sm' : 'text-slate-500')}>
                {l}
              </button>
            ))}
          </div>
        )}

        {byHours && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Fecha"><input type="date" className="input" value={f.from} min={today} onChange={set('from')} required /></Field>
              <Field label="Hora de salida"><input type="time" className="input" value={f.startTime} onChange={set('startTime')} required /></Field>
            </div>
            <div>
              <span className="label">¿Regresas al turno después del {type === 'permiso' ? 'permiso' : 'evento'}?</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[[true, 'Sí, regreso', Undo2], ['unknown', 'Aún no sé', HelpCircle], [false, 'No, termino mi turno', LogOut]].map(([v, l, I]) => (
                  <button key={l} type="button" onClick={() => setF({ ...f, returns: v })} className={cx('flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition', f.returns === v ? 'border-brand-400 bg-brand-50 text-brand-700 ring-4 ring-brand-100' : 'border-slate-200 text-slate-600')}>
                    <I size={14} /> {l}
                  </button>
                ))}
              </div>
            </div>
            {f.returns === true && (
              <Field label="Hora de regreso"><input type="time" className="input" value={f.endTime} onChange={set('endTime')} required /></Field>
            )}
            <div className={cx('rounded-xl p-3 text-xs', type === 'permiso' ? 'bg-violet-50 text-violet-800' : 'bg-rose-50 text-rose-800')}>
              {f.returns === 'unknown' ? (
                <>Duración: <b>por confirmar</b> · desde {f.startTime}. Al salir quedarás <b>en permiso</b> y podrás marcar tu regreso o finalizar el turno.</>
              ) : (
                <>Duración: <b>{hm(durMins)}</b> · {f.startTime} – {until}{!f.returns && <> (fin de tu turno)</>}.</>
              )}
              {type === 'licencia' && <> Descuento aprox. <b>{money((me.salary / PAYROLL.horasMes) * (durMins / 60))}</b>.</>}
              {type === 'permiso' && <> El día del permiso podrás marcar tu salida desde <b>Mi turno</b>.</>}
            </div>
          </>
        )}

        {(type === 'vacaciones' || (type === 'licencia' && f.leaveMode === 'dias')) && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desde"><input type="date" className="input" value={f.from} min={today} onChange={set('from')} required /></Field>
              <Field label="Hasta"><input type="date" className="input" value={f.to} min={f.from} onChange={set('to')} required /></Field>
            </div>
            <div className={cx('rounded-xl p-3 text-xs', type === 'vacaciones' ? 'bg-sky-50 text-sky-800' : 'bg-rose-50 text-rose-800')}>
              {type === 'vacaciones' ? (
                <>Duración: <b>{days} días</b>. Tienes <b>{me.vacationBalance} días</b> disponibles.</>
              ) : (
                <>Duración: <b>{days} día(s)</b>. Se descontarán aprox. <b>{money((me.salary / 30) * days)}</b> de tu nómina.</>
              )}
            </div>
          </>
        )}

        {type === 'horas_extra' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha trabajada"><input type="date" className="input" value={f.date} max={today} onChange={set('date')} /></Field>
            <Field label="Horas"><input type="number" min="1" max="12" className="input" value={f.hours} onChange={set('hours')} /></Field>
            <Field label="Tipo" className="col-span-2">
              <select className="input" value={f.extraType} onChange={set('extraType')}>
                <option value="diurna">Extra diurna (125%)</option>
                <option value="nocturna">Extra nocturna (175%)</option>
                <option value="dominical">Dominical / festiva (200%)</option>
              </select>
            </Field>
          </div>
        )}

        {type === 'prestamo' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monto (COP)"><input type="number" step="100000" min="300000" className="input" value={f.amount} onChange={set('amount')} /></Field>
              <Field label="Cuotas mensuales">
                <select className="input" value={f.installments} onChange={set('installments')}>
                  {[3, 6, 9, 12, 18, 24].map((n) => <option key={n} value={n}>{n} cuotas</option>)}
                </select>
              </Field>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
              Cuota estimada: <b>{money(f.amount / f.installments)}</b> / mes, descontada por nómina. Tasa 0% (beneficio corporativo).
            </div>
          </>
        )}

        <Field label="Motivo / observaciones">
          <textarea rows={3} className="input resize-none" placeholder="Cuéntanos brevemente el motivo…" value={f.reason} onChange={set('reason')} />
        </Field>

        <div>
          <span className="label">Soportes</span>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 px-4 py-3.5 text-sm font-semibold text-slate-500 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700">
            <Paperclip size={16} /> Adjuntar soporte
          </button>
          <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={addFiles} />
          <p className="mt-1.5 text-[11px] text-slate-400">{SUPPORT_HINT[type]}</p>
          {f.evidence.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {f.evidence.map((file, i) => <EvidenceChip key={i} file={file} onRemove={() => setF({ ...f, evidence: f.evidence.filter((_, j) => j !== i) })} />)}
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}
