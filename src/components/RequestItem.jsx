import { Palmtree, CalendarClock, CalendarX2, Timer, HandCoins, Paperclip } from 'lucide-react'
import { REQUEST_TYPES } from '../data/config'
import { fmtDate, money, cx } from '../lib/format'
import { StatusBadge } from './ui'

export const REQ_ICON = { vacaciones: Palmtree, permiso: CalendarClock, licencia: CalendarX2, horas_extra: Timer, prestamo: HandCoins }
export const REQ_TONE = { vacaciones: 'bg-sky-50 text-sky-600', permiso: 'bg-violet-50 text-violet-600', licencia: 'bg-rose-50 text-rose-600', horas_extra: 'bg-amber-50 text-amber-600', prestamo: 'bg-emerald-50 text-emerald-600' }

/** Permiso/licencia por horas: "8 dic · 10:00–12:00 (2 h)" */
const timed = (q) => {
  if (!q.startTime) return `${fmtDate(q.from)} · ${q.hours} h`
  const day = fmtDate(q.from, { day: 'numeric', month: 'short' })
  if (q.returns === 'unknown') return `${day} · desde ${q.startTime} · regreso por confirmar`
  return `${day} · ${q.startTime}–${q.endTime} (${q.hours} h)${q.returns === false ? ' · sin regreso' : ''}`
}

/** Texto corto del tipo de regreso de un permiso. */
export const returnText = (r) => (r === 'unknown' ? 'regreso por confirmar' : r === false ? 'sin regreso' : 'con regreso')

export function requestDetail(q) {
  switch (q.type) {
    case 'licencia':
      if (q.hours && !q.days) return timed(q)
    // falls through
    case 'vacaciones':
      return `${fmtDate(q.from, { day: 'numeric', month: 'short' })} → ${fmtDate(q.to, { day: 'numeric', month: 'short' })} · ${q.days} día${q.days > 1 ? 's' : ''}`
    case 'permiso':
      return timed(q)
    case 'horas_extra':
      return `${fmtDate(q.date)} · ${q.hours} h ${q.extraType}`
    case 'prestamo':
      return `${money(q.amount)} · ${q.installments} cuotas`
    default:
      return ''
  }
}

export default function RequestItem({ q, right, onClick }) {
  const Icon = REQ_ICON[q.type]
  return (
    <div onClick={onClick} className={cx('flex items-center gap-3 px-4 py-3 sm:px-5', onClick && 'cursor-pointer hover:bg-slate-50')}>
      <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', REQ_TONE[q.type])}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
          {REQUEST_TYPES[q.type].label}
          {q.evidence?.length > 0 && <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400"><Paperclip size={11} />{q.evidence.length}</span>}
        </p>
        <p className="truncate text-xs text-slate-500">{requestDetail(q)}</p>
      </div>
      {right ?? <StatusBadge status={q.status} />}
    </div>
  )
}
