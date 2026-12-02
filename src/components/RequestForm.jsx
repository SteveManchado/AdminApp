import { useState } from 'react'
import { Palmtree, CalendarClock, CalendarX2, Timer, HandCoins } from 'lucide-react'
import { Button, Field, Modal } from './ui'
import { useApp } from '../store/AppStore'
import { daysBetween, money, cx } from '../lib/format'

const TYPES = [
  { id: 'vacaciones', label: 'Vacaciones', icon: Palmtree, tone: 'text-sky-600 bg-sky-50' },
  { id: 'permiso', label: 'Permiso', icon: CalendarClock, tone: 'text-violet-600 bg-violet-50' },
  { id: 'licencia', label: 'Licencia no remunerada', icon: CalendarX2, tone: 'text-rose-600 bg-rose-50' },
  { id: 'horas_extra', label: 'Horas extra', icon: Timer, tone: 'text-amber-600 bg-amber-50' },
  { id: 'prestamo', label: 'Préstamo', icon: HandCoins, tone: 'text-emerald-600 bg-emerald-50' },
]

export default function RequestForm({ open, onClose, initialType = 'vacaciones' }) {
  const { me, dispatch, toast, today } = useApp()
  const [type, setType] = useState(initialType)
  const [f, setF] = useState({ from: today, to: today, hours: 2, date: today, extraType: 'diurna', amount: 2000000, installments: 12, reason: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const days = f.from && f.to && f.to >= f.from ? daysBetween(f.from, f.to) : 0

  const submit = (e) => {
    e.preventDefault()
    let data = { empId: me.id, type, reason: f.reason || 'Sin observaciones' }
    if (['vacaciones', 'licencia'].includes(type)) data = { ...data, from: f.from, to: f.to, days }
    if (type === 'permiso') data = { ...data, from: f.from, to: f.from, days: 1, hours: Number(f.hours) }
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

        {['vacaciones', 'licencia'].includes(type) && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desde"><input type="date" className="input" value={f.from} min={today} onChange={set('from')} required /></Field>
              <Field label="Hasta"><input type="date" className="input" value={f.to} min={f.from} onChange={set('to')} required /></Field>
            </div>
            <div className={cx('rounded-xl p-3 text-xs', type === 'vacaciones' ? 'bg-sky-50 text-sky-800' : 'bg-rose-50 text-rose-800')}>
              {type === 'vacaciones' ? (
                <>Solicitas <b>{days} días</b>. Tienes <b>{me.vacationBalance} días</b> disponibles.</>
              ) : (
                <>Se descontarán aprox. <b>{money((me.salary / 30) * days)}</b> de tu nómina por {days} día(s) no remunerado(s).</>
              )}
            </div>
          </>
        )}

        {type === 'permiso' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha"><input type="date" className="input" value={f.from} min={today} onChange={set('from')} /></Field>
            <Field label="Horas"><input type="number" min="1" max="8" className="input" value={f.hours} onChange={set('hours')} /></Field>
          </div>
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
      </form>
    </Modal>
  )
}
