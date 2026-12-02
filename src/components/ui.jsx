import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Inbox } from 'lucide-react'
import { cx, initials } from '../lib/format'

export function Card({ className, children, ...p }) {
  return (
    <div className={cx('rounded-2xl border border-slate-200/70 bg-white shadow-soft', className)} {...p}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
            <Icon size={16} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-ink">{title}</h3>
          {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

const BTN = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  accent: 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-500/30',
  glass: 'bg-white/10 text-white border border-white/20 hover:bg-white/20',
  light: 'bg-white text-brand-800 hover:bg-indigo-50',
  warn: 'bg-amber-400 text-amber-950 hover:bg-amber-300',
}
export function Button({ variant = 'primary', size = 'md', icon: Icon, className, children, ...p }) {
  const s = size === 'sm' ? 'h-8 px-3 text-xs gap-1.5' : size === 'lg' ? 'h-12 px-5 text-sm gap-2' : 'h-10 px-4 text-sm gap-2'
  return (
    <button className={cx('inline-flex shrink-0 items-center justify-center rounded-xl font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50', s, BTN[variant], className)} {...p}>
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  )
}

const TONES = {
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
}
export function Badge({ tone = 'slate', dot, children, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export const STATUS_TONE = { pendiente: 'amber', aprobada: 'emerald', rechazada: 'rose', emitido: 'emerald', activo: 'brand', pagado: 'slate' }
export function StatusBadge({ status }) {
  return (
    <Badge tone={STATUS_TONE[status] || 'slate'} dot>
      {status[0].toUpperCase() + status.slice(1)}
    </Badge>
  )
}

export function Avatar({ emp, size = 36, ring }) {
  return (
    <span
      className={cx('grid shrink-0 place-items-center rounded-full font-bold text-white', ring && 'ring-2 ring-white')}
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, ${emp.color}, ${emp.color}cc)` }}
    >
      {initials(emp.name)}
    </span>
  )
}

export function Stat({ label, value, hint, icon: Icon, tone = 'brand', trend }) {
  const tones = { brand: 'bg-brand-50 text-brand-600', emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', rose: 'bg-rose-50 text-rose-600', sky: 'bg-sky-50 text-sky-600', violet: 'bg-violet-50 text-violet-600' }
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        {Icon && (
          <span className={cx('grid h-8 w-8 place-items-center rounded-lg', tones[tone])}>
            <Icon size={16} />
          </span>
        )}
      </div>
      <p className="tabular mt-2 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{value}</p>
      {(hint || trend) && (
        <p className="mt-1 text-xs text-slate-500">
          {trend && <span className={cx('mr-1 font-semibold', trend.startsWith('-') ? 'text-rose-600' : 'text-emerald-600')}>{trend}</span>}
          {hint}
        </p>
      )}
    </Card>
  )
}

export function Modal({ open, onClose, title, subtitle, children, footer, wide }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  // Portal: evita que la animación de la página atrape el modal debajo de la barra inferior
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('animate-in relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-ink">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="-mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="pb-safe flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-3 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0', className)}>
      <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={cx('flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition', value === t.value ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-slate-700')}
          >
            {t.label}
            {t.count != null && <span className={cx('rounded-full px-1.5 text-[10px]', value === t.value ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-600')}>{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Empty({ title = 'Sin registros', text, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={22} />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-700">{title}</p>
      {text && <p className="mt-1 max-w-xs text-xs text-slate-500">{text}</p>}
    </div>
  )
}

export function Field({ label, children, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

export function Progress({ value, tone = 'bg-brand-500', className }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-slate-100', className)}>
      <div className={cx('h-full rounded-full transition-all', tone)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

export const PRESENCE = {
  working: { label: 'En turno', tone: 'emerald' },
  break: { label: 'En descanso', tone: 'amber' },
  pending: { label: 'Sin marcar', tone: 'slate' },
  done: { label: 'Turno finalizado', tone: 'sky' },
  off: { label: 'Libre hoy', tone: 'slate' },
  ausente: { label: 'Ausente', tone: 'rose' },
  vacaciones: { label: 'Vacaciones', tone: 'violet' },
  licencia: { label: 'Licencia', tone: 'violet' },
  permiso: { label: 'En permiso', tone: 'violet' },
}
