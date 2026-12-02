const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })

export const money = (v) => cop.format(Math.round(v || 0))
export const moneyShort = (v) => {
  const a = Math.abs(v)
  if (a >= 1e9) return `$${num.format(v / 1e9)} MM`
  if (a >= 1e6) return `$${num.format(v / 1e6)} M`
  if (a >= 1e3) return `$${num.format(v / 1e3)} K`
  return money(v)
}
export const number = (v) => num.format(v || 0)

export const pad = (n) => String(n).padStart(2, '0')
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const todayISO = () => isoDate(new Date())

export const fmtDate = (s, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  (typeof s === 'string' ? parseISO(s.slice(0, 10)) : s).toLocaleDateString('es-CO', opts)
export const fmtDay = (s) => fmtDate(s, { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtMonth = (s) => fmtDate(s, { month: 'long', year: 'numeric' })
export const fmtTime = (ts) =>
  ts ? new Date(ts).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true }) : '—'

/** minutos → "7h 45m" */
export const hm = (mins) => {
  const m = Math.max(0, Math.round(mins || 0))
  const h = Math.floor(m / 60)
  return h ? `${h}h ${pad(m % 60)}m` : `${m}m`
}
export const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export const initials = (name) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000) + 1

export const cx = (...c) => c.filter(Boolean).join(' ')
