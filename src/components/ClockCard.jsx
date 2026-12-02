import { useState } from 'react'
import { Coffee, LogIn, LogOut, Play, MapPin, CalendarClock, Undo2, HelpCircle, ShieldCheck, ShieldAlert } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { SHIFTS, SEDES } from '../data/config'
import { shiftWindow, worksOn } from '../data/seed'
import { clock, fmtTime, hm, cx } from '../lib/format'
import { Button, Modal } from './ui'
import { returnText } from './RequestItem'
import CheckInModal from './CheckInModal'
import { fmtDist } from '../lib/geo'

export function useMyShift(emp) {
  const { clockFor, now, today } = useApp()
  const c = clockFor(emp.id)
  const span = (b) => (b.end || now) - b.start
  const breakMs = c ? c.breaks.filter((b) => b.kind !== 'permiso').reduce((s, b) => s + span(b), 0) : 0
  const permisoMs = c ? c.breaks.filter((b) => b.kind === 'permiso').reduce((s, b) => s + span(b), 0) : 0
  const workedMs = c ? (c.out || now) - c.in - breakMs - permisoMs : 0
  const scheduled = worksOn(emp.shift, today) ? shiftWindow(emp.shift, today) : null
  return { c, breakMs, permisoMs, workedMs, scheduled }
}

/** Permiso (o licencia por horas) aprobado para hoy con hora de salida. */
export function useTodayPermiso(emp) {
  const { state, today } = useApp()
  return state.requests.find((q) => q.empId === emp.id && q.status === 'aprobada' && q.startTime && q.from === today && ['permiso', 'licencia'].includes(q.type))
}

export default function ClockCard({ compact }) {
  const { me, dispatch, toast, now } = useApp()
  const { c, breakMs, permisoMs, workedMs, scheduled } = useMyShift(me)
  const permiso = useTodayPermiso(me)
  const permisoUsed = c?.breaks.some((b) => b.kind === 'permiso') || c?.endedBy === 'permiso'
  const shift = SHIFTS[me.shift]
  const status = c?.status || 'off'
  const target = (scheduled?.mins || 480) * 60000 - (me.shift === 'ADM' ? 3600000 : 1800000)
  const pct = Math.min(100, (workedMs / target) * 100)

  const [sede, setSede] = useState(me.sede)
  const [outOpen, setOutOpen] = useState(false)
  const [checkOpen, setCheckOpen] = useState(false)
  const [ret, setRet] = useState(true)
  const [eta, setEta] = useState('')
  const curReturn = c?.permisoReturn ?? permiso?.returns
  const openOut = () => {
    setRet(permiso.returns ?? true)
    setEta(permiso.endTime || '')
    setOutOpen(true)
  }
  const confirmOut = () => {
    const msg = ret === false ? 'Saliste a permiso. Tu turno quedó finalizado' : ret === 'unknown' ? 'Salida a permiso registrada · regreso por confirmar' : 'Salida a permiso registrada'
    act('permiso', msg, { returns: ret, requestId: permiso.id, eta: ret === true ? eta : null })
    setOutOpen(false)
  }
  const act = (action, msg, extra) => {
    dispatch({ type: 'clock', empId: me.id, action, sede, ...extra })
    toast(msg)
  }
  const ringColor = status === 'break' ? '#fbbf24' : status === 'permiso' ? '#c084fc' : '#fb923c'
  const R = 54
  const C = 2 * Math.PI * R

  return (
    <div className="@container relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e1b4b] via-[#2e2a7a] to-brand-700 p-5 text-white shadow-xl shadow-brand-900/20 sm:p-6">
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
      <div className="absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-orange-400/10 blur-2xl" />
      <div className="relative flex flex-col gap-5 @lg:flex-row @lg:items-center">
        {/* Anillo */}
        <div className="relative mx-auto h-36 w-36 shrink-0 @lg:mx-0">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
            <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" />
            <circle cx="64" cy="64" r={R} fill="none" stroke={ringColor} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100} className="transition-all duration-700" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular text-xl font-extrabold">{clock(workedMs)}</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">{status === 'break' ? 'en descanso' : status === 'permiso' ? 'en permiso' : 'trabajado'}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center @lg:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            {new Date(now).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <p className="tabular mt-1 text-2xl font-extrabold @md:text-3xl tracking-tight">{new Date(now).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</p>
          <p className="mt-1 text-sm text-indigo-200">
            {shift.name} · {shift.start} – {shift.end}
            {!scheduled && ' · hoy no tienes turno programado'}
          </p>
          {c?.sede && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 @lg:justify-start">
              {c.photo && <img src={c.photo} alt="Foto de entrada" className="h-7 w-7 rounded-full object-cover ring-2 ring-white/40" />}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-indigo-100">
                <MapPin size={12} className="text-orange-300" /> {SEDES[c.sede].name} · {SEDES[c.sede].kind}
              </span>
              {c.geo && (
                <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', c.geo.inside ? 'bg-emerald-400/20 text-emerald-100' : 'bg-rose-400/25 text-rose-100')}>
                  {c.geo.inside ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />} {c.geo.inside ? 'GPS en sede' : 'Fuera de sede'} · {fmtDist(c.geo.dist)}
                </span>
              )}
            </div>
          )}

          {status === 'off' && (
            <div className="mt-4">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">¿Dónde cumples tu turno hoy?</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/5 p-1" role="radiogroup" aria-label="Sede">
                {Object.values(SEDES).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={sede === s.id}
                    onClick={() => setSede(s.id)}
                    className={cx('flex min-w-0 flex-col items-center rounded-lg px-1 py-2 text-center transition', sede === s.id ? 'bg-white text-brand-800 shadow-sm' : 'text-indigo-100 hover:bg-white/10')}
                  >
                    <span className="flex max-w-full items-center gap-1 truncate text-xs font-bold"><MapPin size={12} className={sede === s.id ? 'text-orange-500' : 'text-indigo-300'} />{s.short}</span>
                    <span className={cx('max-w-full truncate text-[10px]', sede === s.id ? 'text-slate-500' : 'text-indigo-300')}>{s.kind}</span>
                  </button>
                ))}
              </div>
              {!compact && <p className="mt-1.5 text-[11px] text-indigo-300">{SEDES[sede].address}</p>}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2 @xl:flex-row">
            {status === 'off' && (
              <Button size="lg" variant="accent" className="w-full @xl:w-auto" icon={LogIn} onClick={() => setCheckOpen(true)}>
                Marcar entrada
              </Button>
            )}
            {status === 'working' && (
              <>
                <Button size="lg" variant="glass" className="w-full @xl:w-auto" icon={Coffee} onClick={() => act('break', 'Descanso iniciado')}>
                  Iniciar descanso
                </Button>
                <Button size="lg" variant="light" className="w-full @xl:w-auto" icon={LogOut} onClick={() => act('out', 'Salida registrada. ¡Hasta mañana!')}>
                  Marcar salida
                </Button>
              </>
            )}
            {status === 'break' && (
              <Button size="lg" variant="warn" className="w-full @xl:w-auto" icon={Play} onClick={() => act('resume', 'De vuelta al turno')}>
                Terminar descanso
              </Button>
            )}
            {status === 'permiso' && (
              <>
                <Button size="lg" variant="light" className="w-full @xl:w-auto" icon={Undo2} onClick={() => act('permisoBack', 'Regreso de permiso registrado')}>
                  Regresar de permiso
                </Button>
                {curReturn === 'unknown' && (
                  <Button size="lg" variant="glass" className="w-full @xl:w-auto" icon={LogOut} onClick={() => act('out', 'No regresas hoy: turno finalizado')}>
                    No regreso hoy
                  </Button>
                )}
              </>
            )}
            {status === 'done' && (
              <div className="rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold">
                ✅ Turno finalizado{c.endedBy === 'permiso' ? ' por permiso' : ''} · {hm(workedMs / 60000)} trabajadas
              </div>
            )}
          </div>

          {permiso && status !== 'done' && !(permisoUsed && status !== 'permiso') && (
            <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-violet-500/20 p-3 ring-1 ring-violet-300/30 @xl:flex-row @xl:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-2.5 text-left">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-400/30 text-violet-100"><CalendarClock size={16} /></span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{status === 'permiso' ? 'Estás en permiso' : 'Tienes un permiso aprobado hoy'}</p>
                  <p className="text-xs text-indigo-200">
                    {permiso.endTime && curReturn !== 'unknown' ? `${permiso.startTime} – ${c?.permisoEta || permiso.endTime}` : `Desde ${permiso.startTime}`} · {curReturn === false ? 'sin regreso: finaliza tu turno' : curReturn === 'unknown' ? 'regreso por confirmar' : 'con regreso al turno'} · {permiso.reason}
                  </p>
                  {status === 'permiso' && curReturn === 'unknown' && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-100"><HelpCircle size={12} /> Cuando sepas, marca tu regreso o finaliza el turno.</p>
                  )}
                </div>
              </div>
              {status === 'working' && (
                <Button
                  variant="light"
                  icon={CalendarClock}
                  className="w-full @xl:w-auto"
                  onClick={openOut}
                >
                  Salir a permiso
                </Button>
              )}
              {status === 'off' && <span className="text-[11px] text-indigo-200">Marca tu entrada para poder salir a permiso.</span>}
            </div>
          )}
        </div>
      </div>

      <CheckInModal
        open={checkOpen}
        onClose={() => setCheckOpen(false)}
        emp={me}
        sedeId={sede}
        onConfirm={({ photo, geo }) => {
          setCheckOpen(false)
          act('in', geo.inside ? 'Entrada verificada. ¡Buen turno!' : 'Entrada registrada fuera de sede: queda en revisión', { photo, geo })
        }}
      />

      {permiso && (
        <Modal
          open={outOpen}
          onClose={() => setOutOpen(false)}
          title="Salir a permiso"
          subtitle={`${permiso.reason} · aprobado ${returnText(permiso.returns)}`}
          footer={
            <>
              <Button variant="secondary" onClick={() => setOutOpen(false)}>Cancelar</Button>
              <Button icon={ret === false ? LogOut : CalendarClock} onClick={confirmOut}>{ret === false ? 'Salir y finalizar turno' : 'Registrar salida'}</Button>
            </>
          }
        >
          <span className="label">¿Regresas al turno?</span>
          <div className="space-y-2">
            {[
              [true, 'Sí, regreso', 'Quedas en estado “En permiso” hasta que marques tu regreso.', Undo2],
              ['unknown', 'Aún no es claro', 'Sales en permiso sin hora de regreso. Luego marcas tu regreso o finalizas el turno.', HelpCircle],
              [false, 'No regreso', 'Tu turno se finaliza al registrar la salida.', LogOut],
            ].map(([v, l, d, I]) => (
              <button key={l} type="button" onClick={() => setRet(v)} className={cx('flex w-full items-start gap-3 rounded-xl border p-3 text-left transition', ret === v ? 'border-brand-400 bg-brand-50 ring-4 ring-brand-100' : 'border-slate-200 hover:border-slate-300')}>
                <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg', ret === v ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}><I size={16} /></span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{l}</span>
                  <span className="block text-xs text-slate-500">{d}</span>
                </span>
              </button>
            ))}
          </div>
          {ret === true && (
            <label className="mt-3 block">
              <span className="label">Hora estimada de regreso</span>
              <input type="time" className="input" value={eta} onChange={(e) => setEta(e.target.value)} />
            </label>
          )}
          {ret !== permiso.returns && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">El regreso difiere de lo aprobado ({returnText(permiso.returns)}). Talento Humano lo verá al validar tu permiso.</p>
          )}
        </Modal>
      )}

      {c && (
        <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
          {[
            ['Entrada', fmtTime(c.in)],
            [permisoMs ? 'Desc. / permiso' : 'Descansos', permisoMs ? `${hm(breakMs / 60000)} / ${hm(permisoMs / 60000)}` : hm(breakMs / 60000)],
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
