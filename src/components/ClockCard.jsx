import { Coffee, LogIn, LogOut, Play, MapPin } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { SHIFTS } from '../data/config'
import { shiftWindow, worksOn } from '../data/seed'
import { clock, fmtTime, hm, cx } from '../lib/format'
import { Button } from './ui'

export function useMyShift(emp) {
  const { clockFor, now, today } = useApp()
  const c = clockFor(emp.id)
  const breakMs = c ? c.breaks.reduce((s, b) => s + ((b.end || now) - b.start), 0) : 0
  const workedMs = c ? (c.out || now) - c.in - breakMs : 0
  const scheduled = worksOn(emp.shift, today) ? shiftWindow(emp.shift, today) : null
  return { c, breakMs, workedMs, scheduled }
}

export default function ClockCard({ compact }) {
  const { me, dispatch, toast, now } = useApp()
  const { c, breakMs, workedMs, scheduled } = useMyShift(me)
  const shift = SHIFTS[me.shift]
  const status = c?.status || 'off'
  const target = (scheduled?.mins || 480) * 60000 - (me.shift === 'ADM' ? 3600000 : 1800000)
  const pct = Math.min(100, (workedMs / target) * 100)

  const act = (action, msg) => {
    dispatch({ type: 'clock', empId: me.id, action })
    toast(msg)
  }
  const R = 54
  const C = 2 * Math.PI * R

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e1b4b] via-[#2e2a7a] to-brand-700 p-5 text-white shadow-xl shadow-brand-900/20 sm:p-6">
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
      <div className="absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-orange-400/10 blur-2xl" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* Anillo */}
        <div className="relative mx-auto h-36 w-36 shrink-0 sm:mx-0">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
            <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" />
            <circle cx="64" cy="64" r={R} fill="none" stroke={status === 'break' ? '#fbbf24' : '#fb923c'} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100} className="transition-all duration-700" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular text-xl font-extrabold">{clock(workedMs)}</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">{status === 'break' ? 'en descanso' : 'trabajado'}</span>
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            {new Date(now).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold tracking-tight">{new Date(now).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</p>
          <p className="mt-1 text-sm text-indigo-200">
            {shift.name} · {shift.start} – {shift.end}
            {!scheduled && ' · hoy no tienes turno programado'}
          </p>
          {!compact && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-indigo-300">
              <MapPin size={12} /> Sede Montevideo · ubicación verificada
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {status === 'off' && (
              <Button size="lg" variant="accent" className="w-full sm:w-auto" icon={LogIn} onClick={() => act('in', 'Entrada registrada. ¡Buen turno!')}>
                Marcar entrada
              </Button>
            )}
            {status === 'working' && (
              <>
                <Button size="lg" variant="glass" className="w-full sm:w-auto" icon={Coffee} onClick={() => act('break', 'Descanso iniciado')}>
                  Iniciar descanso
                </Button>
                <Button size="lg" variant="light" className="w-full sm:w-auto" icon={LogOut} onClick={() => act('out', 'Salida registrada. ¡Hasta mañana!')}>
                  Marcar salida
                </Button>
              </>
            )}
            {status === 'break' && (
              <Button size="lg" variant="warn" className="w-full sm:w-auto" icon={Play} onClick={() => act('resume', 'De vuelta al turno')}>
                Terminar descanso
              </Button>
            )}
            {status === 'done' && <div className="rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold">✅ Turno finalizado · {hm(workedMs / 60000)} trabajadas</div>}
          </div>
        </div>
      </div>

      {c && (
        <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
          {[
            ['Entrada', fmtTime(c.in)],
            ['Descansos', hm(breakMs / 60000)],
            ['Salida', c.out ? fmtTime(c.out) : '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">{k}</p>
              <p className={cx('tabular mt-0.5 text-sm font-bold')}>{v}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
