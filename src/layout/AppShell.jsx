import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, MoreHorizontal, RefreshCw, Repeat, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { Logo } from '../components/Logo'
import { Avatar } from '../components/ui'
import { useApp } from '../store/AppStore'
import { cx, fmtTime } from '../lib/format'

export default function AppShell({ nav, role }) {
  const { me, logout, login, dispatch, state, toasts, toast } = useApp()
  const [more, setMore] = useState(false)
  const [bell, setBell] = useState(false)
  const navigate = useNavigate()
  const loc = useLocation()
  const mobileMain = nav.slice(0, 4)
  const mobileRest = nav.slice(4)
  const pendingCount = state.requests.filter((q) => q.status === 'pendiente').length + state.documents.filter((d) => d.status === 'pendiente').length

  const switchRole = () => {
    if (role === 'admin') {
      login('worker', 'E001')
      navigate('/app')
    } else {
      login('admin', 'E002')
      navigate('/admin')
    }
    toast(`Cambiaste a la vista ${role === 'admin' ? 'Trabajador' : 'Administrativa'}`)
  }
  const reset = () => {
    if (confirm('¿Restablecer todos los datos de la demo a su estado inicial?')) {
      dispatch({ type: 'reset' })
      toast('Datos de demostración restablecidos')
    }
  }
  const out = () => {
    logout()
    navigate('/login')
  }
  const notifications =
    role === 'admin'
      ? state.requests.filter((q) => q.status === 'pendiente').slice(0, 6).map((q) => ({ id: q.id, text: `${state.employees.find((e) => e.id === q.empId)?.name.split(' ').slice(0, 2).join(' ')} envió una solicitud`, at: q.createdAt, to: '/admin/aprobaciones' }))
      : state.requests.filter((q) => q.empId === me.id && q.reviewedAt).sort((a, b) => b.reviewedAt - a.reviewedAt).slice(0, 6).map((q) => ({ id: q.id, text: `Tu solicitud fue ${q.status}`, at: q.reviewedAt, to: '/app/solicitudes' }))

  const linkCls = ({ isActive }) =>
    cx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', isActive ? 'bg-white/10 text-white' : 'text-indigo-200/80 hover:bg-white/5 hover:text-white')

  return (
    <div className="min-h-dvh lg:pl-60 xl:pl-64">
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col xl:w-64 bg-gradient-to-b from-[#1e1b4b] to-[#13113a] px-4 py-5 lg:flex">
        <div className="px-2">
          <Logo light />
        </div>
        <div className="mt-6 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
          {role === 'admin' ? 'Panel administrativo' : 'Portal del colaborador'}
        </div>
        <nav className="mt-3 flex flex-1 flex-col gap-1">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>
              <n.icon size={18} className="shrink-0" />
              <span className="flex-1">{n.label}</span>
              {n.badge ? <span className="rounded-full bg-orange-400 px-1.5 text-[10px] font-bold text-white">{n.badge}</span> : null}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 pt-3">
          <button onClick={switchRole} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-indigo-200 hover:bg-white/5">
            <Repeat size={15} /> Ver como {role === 'admin' ? 'trabajador' : 'administrador'}
          </button>
          <button onClick={reset} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-indigo-200 hover:bg-white/5">
            <RefreshCw size={15} /> Restablecer demo
          </button>
          <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <Avatar emp={me} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{me.name}</p>
              <p className="truncate text-[11px] text-indigo-300">{me.position}</p>
            </div>
            <button onClick={out} className="rounded-lg p-1.5 text-indigo-300 hover:bg-white/10 hover:text-white" aria-label="Cerrar sesión">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Barra superior */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <Logo sub={false} />
          </div>
          <div className="hidden min-w-0 flex-1 lg:block">
            <p className="text-xs font-medium text-slate-400">Andina Logística S.A.S.</p>
            <p className="truncate text-sm font-bold text-ink">
              Hola, {me.name.split(' ')[0]} 👋
            </p>
          </div>
          <div className="flex-1 lg:hidden" />
          <span className="hidden items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-600 ring-1 ring-orange-200 sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" /> Modo demo
          </span>
          <div className="relative">
            <button onClick={() => setBell(!bell)} className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Notificaciones">
              <Bell size={19} />
              {(role === 'admin' ? pendingCount : notifications.length) > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />}
            </button>
            {bell && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setBell(false)} />
                <div className="animate-in absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Notificaciones</p>
                  {notifications.length === 0 && <p className="px-4 py-6 text-center text-xs text-slate-500">Todo al día ✨</p>}
                  {notifications.map((n) => (
                    <button key={n.id} onClick={() => { setBell(false); navigate(n.to) }} className="block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50">
                      <p className="text-xs font-semibold text-slate-700">{n.text}</p>
                      <p className="text-[11px] text-slate-400">{new Date(n.at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · {fmtTime(n.at)}</p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <button onClick={() => setMore(true)} className="lg:hidden" aria-label="Menú de usuario">
            <Avatar emp={me} size={34} />
          </button>
        </div>
      </header>

      <main key={loc.pathname} className="animate-in mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
        <Outlet />
      </main>

      {/* Navegación inferior móvil */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-lg lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {mobileMain.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold', isActive ? 'text-brand-600' : 'text-slate-400')}>
              {({ isActive }) => (
                <>
                  <span className={cx('grid h-8 w-12 place-items-center rounded-full transition', isActive && 'bg-brand-50')}>
                    <n.icon size={19} />
                  </span>
                  <span className="max-w-full truncate px-1">{n.short || n.label}</span>
                  {n.badge ? <span className="absolute right-[22%] top-1.5 h-2 w-2 rounded-full bg-orange-500" /> : null}
                </>
              )}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold text-slate-400">
            <span className="grid h-8 w-12 place-items-center rounded-full">
              <MoreHorizontal size={19} />
            </span>
            Más
          </button>
        </div>
      </nav>

      {/* Hoja "Más" móvil */}
      {more && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMore(false)} />
          <div className="animate-in pb-safe absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4">
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <Avatar emp={me} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{me.name}</p>
                <p className="truncate text-xs text-slate-500">{me.position}</p>
              </div>
              <button onClick={() => setMore(false)} className="rounded-lg p-2 text-slate-400" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {mobileRest.map((n) => (
                <NavLink key={n.to} to={n.to} onClick={() => setMore(false)} className={({ isActive }) => cx('flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-[11px] font-semibold', isActive ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600')}>
                  <n.icon size={20} />
                  {n.label}
                </NavLink>
              ))}
              <button onClick={() => { setMore(false); switchRole() }} className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 p-3 text-[11px] font-semibold text-slate-600">
                <Repeat size={20} /> Ver como {role === 'admin' ? 'trabajador' : 'admin'}
              </button>
              <button onClick={() => { setMore(false); reset() }} className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 p-3 text-[11px] font-semibold text-slate-600">
                <RefreshCw size={20} /> Restablecer demo
              </button>
              <button onClick={out} className="flex flex-col items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-[11px] font-semibold text-rose-600">
                <LogOut size={20} /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-8">
        {toasts.map((t) => (
          <div key={t.id} className="animate-in pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-xl">
            {t.tone === 'error' ? <AlertCircle size={18} className="text-rose-400" /> : <CheckCircle2 size={18} className="text-emerald-400" />}
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}
