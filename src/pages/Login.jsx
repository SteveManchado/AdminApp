import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, HardHat, ShieldCheck, Clock3, Wallet, FileCheck2 } from 'lucide-react'
import { Logo } from '../components/Logo'
import { Avatar, Button } from '../components/ui'
import { useApp } from '../store/AppStore'
import { cx } from '../lib/format'

export default function Login() {
  const { state, login } = useApp()
  const navigate = useNavigate()
  const [role, setRole] = useState('worker')
  const [empId, setEmpId] = useState('E001')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const workers = state.employees.filter((e) => e.role === 'worker')
  const user = role === 'admin' ? state.employees.find((e) => e.role === 'admin') : state.employees.find((e) => e.id === empId)

  const submit = (e) => {
    e.preventDefault()
    setLoading(true)
    setTimeout(() => {
      login(role, user.id)
      navigate(role === 'admin' ? '/admin' : '/app')
    }, 550)
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Panel de marca */}
      <section className="relative hidden overflow-hidden bg-[#1e1b4b] p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-[26rem] w-[26rem] rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative mt-auto max-w-lg">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            El momento justo para <span className="bg-gradient-to-r from-orange-300 to-amber-200 bg-clip-text text-transparent">tu gente</span>.
          </h1>
          <p className="mt-4 text-indigo-200">Turnos, permisos, nómina y finanzas de talento humano en una sola intranet. Pensada para operaciones con turnos rotativos y equipos administrativos.</p>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[
              [Clock3, 'Control de turnos en tiempo real'],
              [FileCheck2, 'Aprobaciones en un clic'],
              [Wallet, 'Nómina y préstamos'],
              [ShieldCheck, 'Trazabilidad y auditoría'],
            ].map(([I, t]) => (
              <div key={t} className="flex items-center gap-2.5 rounded-xl bg-white/5 p-3 text-sm ring-1 ring-white/10">
                <I size={18} className="text-orange-300" /> {t}
              </div>
            ))}
          </div>
        </div>
        <p className="relative mt-10 text-xs text-indigo-300">© {new Date().getFullYear()} Kairo Software · Demo para Andina Logística S.A.S.</p>
      </section>

      {/* Formulario */}
      <section className="flex flex-col bg-white px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-sm py-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink">Bienvenido de nuevo</h2>
          <p className="mt-1 text-sm text-slate-500">Ingresa a la intranet de Andina Logística.</p>

          <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
            {[
              ['worker', 'Trabajador', HardHat],
              ['admin', 'Administrativo', BriefcaseBusiness],
            ].map(([v, l, I]) => (
              <button key={v} type="button" onClick={() => setRole(v)} className={cx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition', role === v ? 'bg-white text-ink shadow-sm' : 'text-slate-500')}>
                <I size={16} /> {l}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            {role === 'worker' ? (
              <label className="block">
                <span className="label">Usuario (demo: elige un colaborador)</span>
                <select className="input" value={empId} onChange={(e) => setEmpId(e.target.value)}>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} — {w.position}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block">
                <span className="label">Correo corporativo</span>
                <input className="input" readOnly value={user.email} />
              </label>
            )}
            <label className="block">
              <span className="label">Contraseña</span>
              <div className="relative">
                <input className="input pr-10" type={show ? 'text' : 'password'} readOnly value="demo-kairo" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400" aria-label="Mostrar contraseña">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
              <Avatar emp={user} size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {user.position} · {user.area}
                </p>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Ingresando…' : 'Ingresar'} {!loading && <ArrowRight size={16} />}
            </Button>
          </form>
          <p className="mt-6 rounded-xl bg-orange-50 p-3 text-xs text-orange-700 ring-1 ring-orange-200">
            <b>Modo demostración:</b> los datos son ficticios y las acciones se guardan solo en este navegador.
          </p>
        </div>
      </section>
    </div>
  )
}
