import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { buildSeed, livePresence } from '../data/seed'
import { isoDate, todayISO, parseISO } from '../lib/format'
import { REQUEST_TYPES } from '../data/config'

const KEY = 'kairo-demo-state-v7'
const SESSION_KEY = 'kairo-session'
const Ctx = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      const age = (Date.now() - parseISO(s.seededOn).getTime()) / 86400000
      if (s.version === 7 && age < 5) return s
    }
  } catch {
    /* almacenamiento no disponible */
  }
  return buildSeed()
}

let seq = Date.now() % 100000
const uid = (p) => `${p}${++seq}`
const ADMIN_NAME = 'Mariana Ospina Restrepo'

function reducer(state, a) {
  const today = todayISO()
  const log = (text) => [{ id: uid('AU'), at: Date.now(), text }, ...state.audit].slice(0, 60)
  switch (a.type) {
    case 'reset':
      return buildSeed()

    case 'clock': {
      const prev = state.clock[a.empId]?.date === today ? state.clock[a.empId] : null
      const now = Date.now()
      let next
      if (a.action === 'in') next = { date: today, status: 'working', in: now, breaks: [], sede: a.sede, photo: a.photo || null, geo: a.geo || null }
      else if (a.action === 'break') next = { ...prev, status: 'break', breaks: [...prev.breaks, { start: now }] }
      else if (a.action === 'resume' || a.action === 'permisoBack') next = { ...prev, status: 'working', breaks: prev.breaks.map((b, i, arr) => (i === arr.length - 1 ? { ...b, end: now } : b)) }
      else if (a.action === 'permiso' && a.returns) next = { ...prev, status: 'permiso', permisoId: a.requestId, permisoReturn: a.returns, permisoEta: a.eta || null, breaks: [...prev.breaks, { start: now, kind: 'permiso' }] }
      if (a.action === 'out' || (a.action === 'permiso' && !a.returns)) {
        const breaks = prev.breaks.map((b) => (b.end ? b : { ...b, end: now }))
        next = { ...prev, status: 'done', out: now, breaks, ...(a.action === 'permiso' ? { endedBy: 'permiso', permisoId: a.requestId } : {}) }
        const emp = state.employees.find((e) => e.id === a.empId)
        const breakMins = breaks.reduce((s, b) => s + (b.end - b.start) / 60000, 0)
        const worked = (now - prev.in) / 60000 - breakMins
        const rec = { id: uid('A'), empId: a.empId, date: today, shift: emp.shift, status: 'ok', sede: prev.sede || emp.sede, photo: prev.photo, geo: prev.geo, in: prev.in, out: now, breaks, breakMins: Math.round(breakMins), workedMins: Math.round(worked), lateMins: 0, overtimeMins: Math.max(0, Math.round(worked - 480)), live: true, permiso: a.action === 'permiso' || prev.breaks.some((b) => b.kind === 'permiso') }
        return { ...state, clock: { ...state.clock, [a.empId]: next }, attendance: [...state.attendance.filter((x) => !(x.empId === a.empId && x.date === today)), rec] }
      }
      return { ...state, clock: { ...state.clock, [a.empId]: next } }
    }

    case 'permiso/validate': {
      const emp = state.employees.find((e) => e.id === a.empId)
      return { ...state, permisoChecks: { ...(state.permisoChecks || {}), [`${a.empId}-${today}`]: Date.now() }, audit: log(`Validó la salida a permiso de ${emp.name}`) }
    }

    case 'activity/create': {
      const act = { id: uid('AC'), status: 'registrada', createdAt: Date.now(), evidence: [], ...a.data }
      let tasks = state.tasks
      if (a.completeTask) tasks = tasks.map((t) => (t.id === a.completeTask ? { ...t, status: 'completada', completedAt: Date.now() } : t))
      return { ...state, tasks, activities: [act, ...state.activities] }
    }

    case 'activity/delete':
      return { ...state, activities: state.activities.filter((x) => x.id !== a.id) }

    case 'activity/review': {
      const act = state.activities.find((x) => x.id === a.id)
      const emp = state.employees.find((e) => e.id === act.empId)
      return {
        ...state,
        activities: state.activities.map((x) => (x.id === a.id ? { ...x, status: a.status, comment: a.comment || '', reviewedAt: Date.now() } : x)),
        audit: log(`${a.status === 'validada' ? 'Validó' : 'Observó'} la actividad “${act.title}” de ${emp.name}`),
      }
    }

    case 'task/create': {
      const created = a.empIds.map((empId) => ({ id: uid('T'), empId, status: 'pendiente', createdAt: Date.now(), completedAt: null, assignedBy: ADMIN_NAME, ...a.data }))
      return { ...state, tasks: [...created, ...state.tasks], audit: log(`Asignó la tarea “${a.data.title}” a ${a.empIds.length} colaborador(es)`) }
    }

    case 'task/status':
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.id ? { ...t, status: a.status, completedAt: a.status === 'completada' ? Date.now() : null } : t)) }

    case 'task/delete':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== a.id), audit: log('Eliminó una tarea asignada') }

    case 'request/create': {
      const req = { id: uid('R'), status: 'pendiente', createdAt: Date.now(), ...a.data }
      return { ...state, requests: [req, ...state.requests] }
    }

    case 'request/review': {
      const req = state.requests.find((q) => q.id === a.id)
      const emp = state.employees.find((e) => e.id === req.empId)
      const updated = { ...req, status: a.status, comment: a.comment, reviewedBy: ADMIN_NAME, reviewedAt: Date.now() }
      let { loans, employees } = state
      if (a.status === 'aprobada' && req.type === 'prestamo') {
        loans = [{ id: uid('L'), empId: req.empId, requestId: req.id, amount: req.amount, installments: req.installments, installmentValue: Math.round(req.amount / req.installments), paid: 0, startDate: today, status: 'activo' }, ...loans]
      }
      if (a.status === 'aprobada' && req.type === 'vacaciones') {
        employees = employees.map((e) => (e.id === req.empId ? { ...e, vacationBalance: Math.max(0, e.vacationBalance - req.days) } : e))
      }
      return {
        ...state, loans, employees,
        requests: state.requests.map((q) => (q.id === a.id ? updated : q)),
        audit: log(`${a.status === 'aprobada' ? 'Aprobó' : 'Rechazó'} ${REQUEST_TYPES[req.type].label.toLowerCase()} de ${emp.name}`),
      }
    }

    case 'request/cancel':
      return { ...state, requests: state.requests.filter((q) => q.id !== a.id) }

    case 'doc/create':
      return { ...state, documents: [{ id: uid('D'), status: 'pendiente', createdAt: Date.now(), ...a.data }, ...state.documents] }

    case 'doc/issue':
      return { ...state, documents: state.documents.map((d) => (d.id === a.id ? { ...d, status: 'emitido', issuedAt: Date.now() } : d)), audit: log('Emitió un documento de Talento Humano') }

    case 'employee/update': {
      const emp = state.employees.find((e) => e.id === a.id)
      return { ...state, employees: state.employees.map((e) => (e.id === a.id ? { ...e, ...a.patch } : e)), audit: log(`Actualizó ${Object.keys(a.patch).join(', ')} de ${emp.name}`) }
    }

    case 'employee/add':
      return { ...state, employees: [...state.employees, a.employee], audit: log(`Registró a ${a.employee.name}`) }

    case 'loan/pay':
      return { ...state, loans: state.loans.map((l) => (l.id === a.id ? { ...l, paid: Math.min(l.installments, l.paid + 1), status: l.paid + 1 >= l.installments ? 'pagado' : 'activo' } : l)), audit: log('Registró abono extraordinario a préstamo') }

    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null
    } catch {
      return null
    }
  })
  const [toasts, setToasts] = useState([])
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignorar */
    }
  }, [state])
  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      /* ignorar */
    }
  }, [session])
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const toast = useCallback((text, tone = 'success') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const value = useMemo(() => {
    const today = isoDate(new Date(now))
    const empById = Object.fromEntries(state.employees.map((e) => [e.id, e]))
    const clockFor = (empId) => (state.clock[empId]?.date === today ? state.clock[empId] : null)
    const presence = (emp) => livePresence(emp, now, clockFor(emp.id), state.requests)
    const me = session ? empById[session.empId] : null
    return {
      state, dispatch, session, me, now, today, empById, clockFor, presence, toast, toasts,
      login: (role, empId) => setSession({ role, empId }),
      logout: () => setSession(null),
    }
  }, [state, session, now, toasts, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)
