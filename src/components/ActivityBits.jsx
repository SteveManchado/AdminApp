import { CalendarClock, MapPin, Paperclip, MessageSquareWarning } from 'lucide-react'
import { Badge } from './ui'
import { EvidenceChip } from './ActivityForm'
import { SEDES, PRIORITY, TASK_STATUS, ACTIVITY_STATUS } from '../data/config'
import { fmtDate, hm, cx } from '../lib/format'

export function ActivityRow({ a, emp, right, expanded, onClick }) {
  const st = ACTIVITY_STATUS[a.status]
  return (
    <div onClick={onClick} className={cx('px-4 py-3 sm:px-5', onClick && 'cursor-pointer hover:bg-slate-50/70')}>
      <div className="flex items-start gap-3">
        {emp}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-semibold text-ink">{a.title}</p>
            <span className="tabular shrink-0 text-sm font-bold text-ink">{hm(a.minutes)}</span>
          </div>
          {a.description && <p className={cx('mt-0.5 text-xs text-slate-500', !expanded && 'line-clamp-1')}>{a.description}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{a.function}</Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><MapPin size={11} />{SEDES[a.sede]?.short}</span>
            {a.evidence?.length > 0 && <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Paperclip size={11} />{a.evidence.length}</span>}
            {a.taskId && <Badge tone="violet">Tarea asignada</Badge>}
            <span className="ml-auto">{right ?? <Badge tone={st.tone} dot>{st.label}</Badge>}</span>
          </div>
          {expanded && a.evidence?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">{a.evidence.map((f, i) => <EvidenceChip key={i} file={f} />)}</div>
          )}
          {a.status === 'observada' && a.comment && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-rose-50 p-2 text-[11px] text-rose-700"><MessageSquareWarning size={13} className="mt-px shrink-0" />{a.comment}</p>
          )}
        </div>
      </div>
    </div>
  )
}

export function dueInfo(t, today) {
  if (t.status === 'completada') return { text: 'Completada', tone: 'text-emerald-600' }
  const days = Math.round((new Date(t.due + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000)
  if (days < 0) return { text: `Vencida hace ${-days} día${days === -1 ? '' : 's'}`, tone: 'text-rose-600' }
  if (days === 0) return { text: 'Vence hoy', tone: 'text-amber-600' }
  if (days === 1) return { text: 'Vence mañana', tone: 'text-amber-600' }
  return { text: `Vence ${fmtDate(t.due, { day: 'numeric', month: 'short' })}`, tone: 'text-slate-500' }
}

export function TaskCard({ t, today, header, actions }) {
  const due = dueInfo(t, today)
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
      {header}
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-sm font-bold text-ink">{t.title}</p>
        <Badge tone={PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Badge>
      </div>
      {t.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{t.description}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        <span className={cx('inline-flex items-center gap-1 font-semibold', due.tone)}><CalendarClock size={12} />{due.text}</span>
        <span className="text-slate-500">~{t.estimatedHours} h</span>
        {t.sede && <span className="inline-flex items-center gap-1 text-slate-500"><MapPin size={11} />{SEDES[t.sede]?.short}</span>}
        <Badge tone={TASK_STATUS[t.status].tone} dot>{TASK_STATUS[t.status].label}</Badge>
      </div>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
