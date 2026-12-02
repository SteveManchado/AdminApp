import { PAYROLL } from '../data/config'
import { isoDate } from './format'

const inMonth = (iso, mk) => iso && iso.slice(0, 7) === mk

/** Días de un rango [from,to] que caen en el mes mk (YYYY-MM). */
const daysInMonth = (from, to, mk) => {
  let n = 0
  const d = new Date(from + 'T00:00:00')
  const end = new Date(to + 'T00:00:00')
  while (d <= end) {
    const iso = isoDate(d)
    if (inMonth(iso, mk)) n++
    d.setDate(d.getDate() + 1)
  }
  return n
}

/** Calcula el desprendible mensual de un empleado. */
export function payslip(emp, mk, state) {
  const { requests, loans } = state
  const P = PAYROLL
  const hourly = emp.salary / P.horasMes
  const daily = emp.salary / 30
  const mine = requests.filter((q) => q.empId === emp.id && q.status === 'aprobada')

  const earnings = [{ concept: 'Salario básico', qty: '30 días', value: emp.salary }]
  if (emp.salary <= P.smmlv * 2) earnings.push({ concept: 'Auxilio de transporte', qty: '30 días', value: P.auxTransporte })

  const extrasByType = {}
  mine.filter((q) => q.type === 'horas_extra' && inMonth(q.date, mk)).forEach((q) => {
    extrasByType[q.extraType] = (extrasByType[q.extraType] || 0) + q.hours
  })
  Object.entries(extrasByType).forEach(([t, h]) => {
    const conf = P.extra[t]
    earnings.push({ concept: conf.label, qty: `${h} h`, value: Math.round(h * hourly * conf.factor) })
  })
  if (emp.shift === 'C') {
    const nightHours = 8 * 21
    earnings.push({ concept: P.extra.recargoNocturno.label, qty: `${nightHours} h`, value: Math.round(nightHours * hourly * P.extra.recargoNocturno.factor) })
  }

  const deductions = []
  const leaves = mine.filter((q) => q.type === 'licencia')
  const leaveDays = leaves.filter((q) => q.days).reduce((s, q) => s + daysInMonth(q.from, q.to, mk), 0)
  const leaveHours = leaves.filter((q) => !q.days && q.hours && inMonth(q.from, mk)).reduce((s, q) => s + q.hours, 0)
  if (leaveDays) deductions.push({ concept: 'Licencia no remunerada', qty: `${leaveDays} días`, value: Math.round(daily * leaveDays), kind: 'licencia' })
  if (leaveHours) deductions.push({ concept: 'Licencia no remunerada', qty: `${leaveHours} h`, value: Math.round(hourly * leaveHours), kind: 'licencia' })

  const transport = earnings.find((e) => e.concept === 'Auxilio de transporte')?.value || 0
  const leaveTotal = deductions.filter((d) => d.kind === 'licencia').reduce((s, d) => s + d.value, 0)
  const ibc = earnings.reduce((s, e) => s + e.value, 0) - transport - leaveTotal
  deductions.push({ concept: 'Aporte salud (4%)', qty: '', value: Math.round(ibc * P.salud), kind: 'ss' })
  deductions.push({ concept: 'Aporte pensión (4%)', qty: '', value: Math.round(ibc * P.pension), kind: 'ss' })
  if (emp.salary >= P.smmlv * 4) deductions.push({ concept: 'Fondo de solidaridad (1%)', qty: '', value: Math.round(ibc * P.fondoSolidaridad), kind: 'ss' })

  loans.filter((l) => l.empId === emp.id).forEach((l) => {
    const idx = monthIndex(l.startDate.slice(0, 7), mk)
    if (idx >= 1 && idx <= l.installments) {
      deductions.push({ concept: 'Cuota préstamo', qty: `${idx}/${l.installments}`, value: l.installmentValue, kind: 'prestamo' })
    }
  })

  const totalEarnings = earnings.reduce((s, e) => s + e.value, 0)
  const totalDeductions = deductions.reduce((s, e) => s + e.value, 0)
  const E = P.empleador
  const employerCost = Math.round(ibc * (E.salud + E.pension + E.arl + E.caja + E.icbf + E.sena + E.prestaciones))
  return { emp, period: mk, earnings, deductions, totalEarnings, totalDeductions, net: totalEarnings - totalDeductions, ibc, employerCost, leaveDays }
}

/** Meses transcurridos entre dos YYYY-MM (b - a). */
export const monthIndex = (a, b) => {
  const [ya, ma] = a.split('-').map(Number)
  const [yb, mb] = b.split('-').map(Number)
  return (yb - ya) * 12 + (mb - ma)
}

export const lastMonths = (n, now = new Date()) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

export const monthLabel = (mk, style = 'short') => {
  const s = new Date(mk + '-15T12:00:00').toLocaleDateString('es-CO', { month: style, ...(style === 'long' ? { year: 'numeric' } : {}) }).replace('.', '')
  return s[0].toUpperCase() + s.slice(1)
}

/** Resumen financiero de la empresa para un mes. */
export function monthSummary(mk, state) {
  const active = state.employees.filter((e) => e.status === 'activo')
  const slips = active.map((e) => payslip(e, mk, state))
  const sum = (fn) => slips.reduce((s, p) => s + fn(p), 0)
  const byKind = (k) => sum((p) => p.deductions.filter((d) => d.kind === k).reduce((s, d) => s + d.value, 0))
  const extras = sum((p) => p.earnings.filter((e) => /Extra|Recargo/.test(e.concept)).reduce((s, e) => s + e.value, 0))
  const disbursed = state.loans.filter((l) => l.startDate.slice(0, 7) === mk).reduce((s, l) => s + l.amount, 0)
  return {
    mk,
    gross: sum((p) => p.totalEarnings),
    net: sum((p) => p.net),
    employer: sum((p) => p.employerCost),
    extras,
    leaves: byKind('licencia'),
    loanRepayments: byKind('prestamo'),
    socialSecurity: byKind('ss'),
    disbursed,
    headcount: active.length,
    slips,
  }
}
