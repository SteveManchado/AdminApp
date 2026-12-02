// Generador determinista de datos de demostración.
// Todo se calcula relativo a la fecha actual para que la demo siempre se vea "viva".
import { SHIFTS } from './config'
import { isoDate, parseISO, pad } from '../lib/format'

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hashStr = (s) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261)

// [nombre, área, cargo, turno, salario, contrato]
const PEOPLE = [
  ['Laura Gómez Paredes', 'Logística', 'Coordinadora de despachos', 'ADM', 3_400_000, 'Indefinido'],
  ['Mariana Ospina Restrepo', 'Talento Humano', 'Directora de Talento Humano', 'ADM', 8_200_000, 'Indefinido'],
  ['Andrés Felipe Rojas', 'Operaciones', 'Jefe de operaciones', 'ADM', 6_500_000, 'Indefinido'],
  ['Juan David Cárdenas', 'Operaciones', 'Supervisor de turno', 'A', 3_200_000, 'Indefinido'],
  ['Carlos Mario Henao', 'Operaciones', 'Operario de bodega', 'A', 1_650_000, 'Fijo 1 año'],
  ['Yeison Andrés Mosquera', 'Operaciones', 'Montacarguista', 'A', 1_950_000, 'Indefinido'],
  ['Luisa Fernanda Patiño', 'Operaciones', 'Operaria de bodega', 'A', 1_650_000, 'Obra o labor'],
  ['Brayan Stiven Muñoz', 'Operaciones', 'Operario de bodega', 'B', 1_650_000, 'Fijo 1 año'],
  ['Diana Marcela Rincón', 'Operaciones', 'Supervisora de turno', 'B', 3_200_000, 'Indefinido'],
  ['Jhon Fredy Castaño', 'Operaciones', 'Montacarguista', 'B', 1_950_000, 'Indefinido'],
  ['Kevin Alexis Ortiz', 'Operaciones', 'Operario de bodega', 'B', 1_650_000, 'Obra o labor'],
  ['Wilson Arley Quintero', 'Operaciones', 'Vigilante de bodega', 'C', 1_800_000, 'Indefinido'],
  ['Edwin Javier Salazar', 'Operaciones', 'Operario nocturno', 'C', 1_750_000, 'Fijo 1 año'],
  ['Natalia Andrea Vélez', 'Operaciones', 'Supervisora nocturna', 'C', 3_400_000, 'Indefinido'],
  ['Sergio Iván Pineda', 'Logística', 'Conductor', 'A', 2_150_000, 'Indefinido'],
  ['Oscar Eduardo Lozano', 'Logística', 'Conductor', 'B', 2_150_000, 'Indefinido'],
  ['Paola Andrea Suárez', 'Logística', 'Auxiliar logística', 'A', 1_700_000, 'Fijo 1 año'],
  ['Julián Camilo Arango', 'Logística', 'Auxiliar logístico', 'F', 1_700_000, 'Obra o labor'],
  ['Valentina Ríos Mejía', 'Comercial', 'Ejecutiva comercial', 'ADM', 3_000_000, 'Indefinido'],
  ['Santiago Morales Duque', 'Comercial', 'Gerente comercial', 'ADM', 9_500_000, 'Indefinido'],
  ['Camila Herrera Zapata', 'Comercial', 'Ejecutiva comercial', 'ADM', 3_000_000, 'Fijo 1 año'],
  ['Daniel Esteban Torres', 'Tecnología', 'Desarrollador full stack', 'ADM', 5_800_000, 'Indefinido'],
  ['Manuela Correa Giraldo', 'Tecnología', 'Analista de soporte', 'ADM', 2_900_000, 'Indefinido'],
  ['Felipe Alejandro Nieto', 'Tecnología', 'Analista de datos', 'ADM', 4_900_000, 'Indefinido'],
  ['Sara Lucía Bermúdez', 'Talento Humano', 'Analista de nómina', 'ADM', 3_100_000, 'Indefinido'],
  ['Ricardo Antonio Vargas', 'Finanzas', 'Contador', 'ADM', 4_600_000, 'Indefinido'],
  ['Angélica María Pardo', 'Finanzas', 'Auxiliar contable', 'ADM', 2_200_000, 'Fijo 1 año'],
  ['Mónica Liliana Acosta', 'Servicio al cliente', 'Agente de servicio', 'A', 1_800_000, 'Indefinido'],
  ['Cristian David León', 'Servicio al cliente', 'Agente de servicio', 'B', 1_800_000, 'Fijo 1 año'],
  ['Tatiana Ruiz Cifuentes', 'Servicio al cliente', 'Agente fin de semana', 'F', 1_800_000, 'Obra o labor'],
  ['Hernán Darío Galeano', 'Operaciones', 'Técnico de mantenimiento', 'F', 2_600_000, 'Indefinido'],
  ['Lina Marcela Ocampo', 'Comercial', 'Asistente comercial', 'ADM', 2_100_000, 'Fijo 1 año'],
]

const EPS = ['Sura', 'Sanitas', 'Compensar', 'Nueva EPS', 'Salud Total', 'Famisanar']
const AFP = ['Porvenir', 'Protección', 'Colfondos', 'Colpensiones', 'Skandia']
const BANKS = ['Bancolombia', 'Davivienda', 'Banco de Bogotá', 'BBVA', 'Nequi', 'Banco Popular']
const COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#3b82f6']

export const timeOn = (dateISO, hhmm, addDays = 0) => {
  const d = parseISO(dateISO)
  const [h, m] = hhmm.split(':').map(Number)
  d.setDate(d.getDate() + addDays)
  d.setHours(h, m, 0, 0)
  return d.getTime()
}
export const shiftWindow = (shiftId, dateISO) => {
  const s = SHIFTS[shiftId]
  const start = timeOn(dateISO, s.start)
  let end = timeOn(dateISO, s.end)
  if (end <= start) end += 86400000
  return { start, end, mins: (end - start) / 60000 }
}
export const worksOn = (shiftId, dateISO) => SHIFTS[shiftId].days.includes(parseISO(dateISO).getDay())

const addDays = (iso, n) => {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}
const monthKey = (iso) => iso.slice(0, 7)

export function buildSeed(now = new Date()) {
  const r = rng(20261202)
  const pick = (arr) => arr[Math.floor(r() * arr.length)]
  const between = (a, b) => Math.round(a + r() * (b - a))
  const today = isoDate(now)
  let seq = 1
  const id = (p) => `${p}${String(seq++).padStart(4, '0')}`

  // ---------- Empleados ----------
  const employees = PEOPLE.map(([name, area, position, shift, salary, contract], i) => {
    const hire = new Date(now)
    hire.setDate(hire.getDate() - between(140, 3200))
    const first = name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    const last = name.split(' ').slice(-2, -1)[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    return {
      id: `E${String(i + 1).padStart(3, '0')}`,
      name,
      document: `${between(10, 1100)}.${between(100, 999)}.${between(100, 999)}`,
      email: `${first}.${last}@andinalogistica.co`,
      phone: `3${between(0, 2)}${between(0, 9)} ${between(100, 999)} ${between(1000, 9999)}`,
      area,
      position,
      shift,
      salary,
      contract,
      hireDate: isoDate(hire),
      eps: pick(EPS),
      afp: pick(AFP),
      bank: pick(BANKS),
      account: `***${between(1000, 9999)}`,
      color: COLORS[i % COLORS.length],
      vacationBalance: between(3, 22),
      status: 'activo',
      role: i === 1 ? 'admin' : 'worker',
    }
  })

  // ---------- Solicitudes ----------
  const requests = []
  const start6 = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const created = (iso, back = 3) => timeOn(addDays(iso, -between(1, back)), `${pad(between(7, 17))}:${pad(between(0, 59))}`)
  const reviewer = 'Mariana Ospina Restrepo'

  employees.forEach((e) => {
    // Horas extra aprobadas históricas (operativos más)
    const operative = e.shift !== 'ADM'
    for (let m = 0; m < 6; m++) {
      const count = operative ? between(1, 3) : between(0, 1)
      for (let k = 0; k < count; k++) {
        const d = new Date(start6.getFullYear(), start6.getMonth() + m, between(1, 27))
        const iso = isoDate(d)
        if (iso >= today) continue
        const extraType = d.getDay() === 0 ? 'dominical' : e.shift === 'C' || r() < 0.25 ? 'nocturna' : 'diurna'
        requests.push({
          id: id('R'), empId: e.id, type: 'horas_extra', status: 'aprobada', createdAt: created(iso), date: iso,
          hours: between(2, 6), extraType, reason: pick(['Cierre de inventario', 'Pico de despachos', 'Cubrir ausencia de compañero', 'Mantenimiento programado', 'Cargue de contenedor']),
          reviewedBy: reviewer, reviewedAt: created(iso, 1),
        })
      }
    }
    // Vacaciones / permisos históricos
    if (r() < 0.55) {
      const from = addDays(today, -between(20, 150))
      const days = between(3, 10)
      requests.push({ id: id('R'), empId: e.id, type: 'vacaciones', status: 'aprobada', createdAt: created(from, 20), from, to: addDays(from, days - 1), days, reason: 'Descanso anual', reviewedBy: reviewer, reviewedAt: created(from, 10) })
    }
    if (r() < 0.6) {
      const from = addDays(today, -between(5, 160))
      requests.push({ id: id('R'), empId: e.id, type: 'permiso', status: r() < 0.85 ? 'aprobada' : 'rechazada', createdAt: created(from, 5), from, to: from, days: 1, hours: between(2, 8), reason: pick(['Cita médica', 'Diligencia personal', 'Calamidad doméstica', 'Reunión colegio de los hijos', 'Trámite bancario']), reviewedBy: reviewer, reviewedAt: created(from, 2) })
    }
  })
  // Licencias no remuneradas (impactan nómina)
  ;['E005', 'E008', 'E013', 'E017', 'E029', 'E011'].forEach((empId, i) => {
    const from = addDays(today, -between(8, 140) + (i === 0 ? 0 : 0))
    const days = between(1, 4)
    requests.push({ id: id('R'), empId, type: 'licencia', status: 'aprobada', createdAt: created(from, 6), from, to: addDays(from, days - 1), days, reason: pick(['Asunto familiar', 'Viaje personal', 'Trámite fuera de la ciudad']), reviewedBy: reviewer, reviewedAt: created(from, 3) })
  })

  // ---------- Préstamos ----------
  const loans = []
  const loanPlan = [
    ['E001', 4_000_000, 12, 4], ['E005', 1_500_000, 6, 2], ['E009', 6_000_000, 18, 9], ['E012', 2_000_000, 10, 7],
    ['E016', 3_500_000, 12, 1], ['E022', 8_000_000, 24, 14], ['E027', 1_200_000, 6, 6], ['E031', 2_500_000, 12, 3],
  ]
  loanPlan.forEach(([empId, amount, installments, monthsAgo]) => {
    const startDate = isoDate(new Date(now.getFullYear(), now.getMonth() - monthsAgo, 5))
    const paid = Math.min(installments, monthsAgo)
    const reqId = id('R')
    requests.push({ id: reqId, empId, type: 'prestamo', status: 'aprobada', createdAt: created(startDate, 8), amount, installments, reason: pick(['Mejoras de vivienda', 'Gastos educativos', 'Compra de moto', 'Gastos médicos', 'Libre inversión']), reviewedBy: reviewer, reviewedAt: created(startDate, 3) })
    loans.push({ id: id('L'), empId, requestId: reqId, amount, installments, installmentValue: Math.round(amount / installments), paid, startDate, status: paid >= installments ? 'pagado' : 'activo' })
  })

  // ---------- Pendientes recientes (bandeja del admin) ----------
  const pending = [
    ['E001', { type: 'permiso', from: addDays(today, 6), to: addDays(today, 6), days: 1, hours: 4, reason: 'Cita médica especialista' }],
    ['E004', { type: 'vacaciones', from: addDays(today, 18), to: addDays(today, 32), days: 15, reason: 'Vacaciones de fin de año' }],
    ['E007', { type: 'horas_extra', date: addDays(today, -1), hours: 3, extraType: 'diurna', reason: 'Cierre de inventario mensual' }],
    ['E010', { type: 'horas_extra', date: addDays(today, -2), hours: 4, extraType: 'nocturna', reason: 'Cargue de contenedor urgente' }],
    ['E013', { type: 'prestamo', amount: 3_000_000, installments: 12, reason: 'Gastos educativos' }],
    ['E019', { type: 'vacaciones', from: addDays(today, 22), to: addDays(today, 29), days: 6, reason: 'Viaje familiar' }],
    ['E024', { type: 'licencia', from: addDays(today, 9), to: addDays(today, 10), days: 2, reason: 'Trámite personal fuera de la ciudad' }],
    ['E028', { type: 'permiso', from: addDays(today, 2), to: addDays(today, 2), days: 1, hours: 3, reason: 'Diligencia bancaria' }],
    ['E015', { type: 'horas_extra', date: addDays(today, -3), hours: 5, extraType: 'dominical', reason: 'Ruta especial domingo' }],
    ['E030', { type: 'prestamo', amount: 1_800_000, installments: 6, reason: 'Reparación de vivienda' }],
  ]
  pending.forEach(([empId, data]) => requests.push({ id: id('R'), empId, status: 'pendiente', createdAt: now.getTime() - between(1, 72) * 3600000, ...data }))
  // Vacaciones en curso hoy (para que el dashboard muestre personas ausentes)
  ;['E021', 'E017'].forEach((empId) => {
    const from = addDays(today, -between(1, 4))
    requests.push({ id: id('R'), empId, type: 'vacaciones', status: 'aprobada', createdAt: created(from, 15), from, to: addDays(from, 9), days: 10, reason: 'Vacaciones programadas', reviewedBy: reviewer, reviewedAt: created(from, 8) })
  })

  // ---------- Asistencia histórica (60 días) ----------
  const absentOn = (empId, iso) =>
    requests.find((q) => q.empId === empId && q.status === 'aprobada' && ['vacaciones', 'licencia'].includes(q.type) && q.from <= iso && iso <= q.to)

  const attendance = []
  employees.forEach((e) => {
    for (let back = 60; back >= 1; back--) {
      const iso = addDays(today, -back)
      if (!worksOn(e.shift, iso)) continue
      const off = absentOn(e.id, iso)
      if (off) {
        attendance.push({ id: id('A'), empId: e.id, date: iso, shift: e.shift, status: off.type === 'vacaciones' ? 'vacaciones' : 'licencia', workedMins: 0, lateMins: 0, overtimeMins: 0, breakMins: 0 })
        continue
      }
      const roll = r()
      if (roll < 0.025) {
        attendance.push({ id: id('A'), empId: e.id, date: iso, shift: e.shift, status: 'ausente', workedMins: 0, lateMins: 0, overtimeMins: 0, breakMins: 0 })
        continue
      }
      const w = shiftWindow(e.shift, iso)
      const late = roll < 0.11 ? between(6, 42) : 0
      const inTs = w.start + (late ? late : -between(0, 12)) * 60000
      const overtime = r() < 0.1 ? between(45, 150) : 0
      const outTs = w.end + (overtime || between(-3, 14)) * 60000
      const breakMins = e.shift === 'ADM' ? between(55, 70) : between(25, 40)
      const breakStart = w.start + (w.mins / 2) * 60000
      attendance.push({
        id: id('A'), empId: e.id, date: iso, shift: e.shift, status: late ? 'tarde' : 'ok',
        in: inTs, out: outTs, breaks: [{ start: breakStart, end: breakStart + breakMins * 60000 }],
        breakMins, workedMins: Math.round((outTs - inTs) / 60000 - breakMins), lateMins: late, overtimeMins: overtime,
      })
    }
  })

  // ---------- Documentos ----------
  const documents = []
  const docTypes = ['certificado', 'desprendible', 'certificado', 'ingresos', 'desprendible']
  for (let i = 0; i < 18; i++) {
    const e = employees[between(0, employees.length - 1)]
    const back = between(0, 40)
    const type = docTypes[i % docTypes.length]
    const status = back < 2 && i % 3 === 0 ? 'pendiente' : 'emitido'
    const d = new Date(now)
    d.setMonth(d.getMonth() - (type === 'desprendible' ? between(1, 4) : 0))
    documents.push({ id: id('D'), empId: e.id, type, status, createdAt: now.getTime() - back * 86400000 - between(1, 9) * 3600000, period: monthKey(isoDate(d)), addressedTo: type === 'certificado' ? pick(['A quien interese', 'Banco Davivienda', 'Embajada de España', 'Arrendamientos Bogotá']) : null })
  }

  // ---------- Notificaciones / avisos ----------
  const announcements = [
    { id: 'N1', title: 'Pago de prima de servicios', body: 'La prima de diciembre se consignará el 18 de diciembre junto con la segunda quincena.', tag: 'Nómina', date: addDays(today, -1) },
    { id: 'N2', title: 'Novena navideña y cierre de año', body: 'Te esperamos el 20 de diciembre a las 4:00 p.m. en la plazoleta principal. ¡Habrá rifas!', tag: 'Bienestar', date: addDays(today, -3) },
    { id: 'N3', title: 'Actualiza tus datos bancarios', body: 'Recuerda validar tu cuenta de nómina antes del cierre del periodo.', tag: 'Talento Humano', date: addDays(today, -6) },
  ]

  return { version: 3, seededOn: today, employees, requests, loans, attendance, documents, announcements, clock: {}, audit: [] }
}

/** Estado de presencia en vivo derivado del horario (se sobrescribe con marcaciones reales). */
export function livePresence(emp, now = Date.now(), clockOverride, requests = []) {
  if (clockOverride) return clockOverride.status === 'done' ? 'done' : clockOverride.status
  const today = isoDate(new Date(now))
  const onLeave = requests.find((q) => q.empId === emp.id && q.status === 'aprobada' && ['vacaciones', 'licencia'].includes(q.type) && q.from <= today && today <= q.to)
  if (onLeave) return onLeave.type === 'vacaciones' ? 'vacaciones' : 'licencia'
  // turno nocturno que empezó ayer
  const yesterday = isoDate(new Date(now - 86400000))
  const candidates = [today, yesterday].filter((d) => worksOn(emp.shift, d)).map((d) => shiftWindow(emp.shift, d))
  const active = candidates.find((w) => now >= w.start - 15 * 60000 && now <= w.end + 10 * 60000)
  const h = hashStr(emp.id + today)
  if (!active) {
    const todayW = worksOn(emp.shift, today) ? shiftWindow(emp.shift, today) : null
    if (todayW && now > todayW.end) return h % 29 === 0 ? 'ausente' : 'done'
    return todayW ? 'pending' : 'off'
  }
  if (h % 23 === 0) return 'ausente'
  const mid = active.start + (active.end - active.start) / 2
  if (now > mid - 20 * 60000 && now < mid + 40 * 60000 && h % 3 === 0) return 'break'
  if (now < active.start + 25 * 60000 && h % 7 === 0) return 'pending'
  return 'working'
}
