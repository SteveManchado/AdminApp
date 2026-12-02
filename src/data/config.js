// Parámetros de nómina (Colombia). Valores de referencia para la demo:
// ajústalos aquí y toda la aplicación se recalcula.
export const PAYROLL = {
  smmlv: 1_423_500, // salario mínimo mensual
  auxTransporte: 200_000, // aplica si salario <= 2 SMMLV
  horasMes: 220, // horas ordinarias al mes (base hora ordinaria)
  salud: 0.04,
  pension: 0.04,
  fondoSolidaridad: 0.01, // si salario >= 4 SMMLV
  // Recargos de horas extra
  extra: {
    diurna: { label: 'Extra diurna', factor: 1.25 },
    nocturna: { label: 'Extra nocturna', factor: 1.75 },
    dominical: { label: 'Extra dominical/festiva', factor: 2.0 },
    recargoNocturno: { label: 'Recargo nocturno', factor: 0.35 },
  },
  // Aportes del empleador (para el módulo financiero)
  empleador: { salud: 0.085, pension: 0.12, arl: 0.00522, caja: 0.04, icbf: 0.03, sena: 0.02, prestaciones: 0.2183 },
}

export const CLIENT_COMPANY = {
  name: 'Andina Logística S.A.S.',
  nit: '901.482.317-6',
  city: 'Bogotá D.C.',
  address: 'Cra. 68 # 24B-10, Zona Industrial Montevideo',
  phone: '(601) 745 2290',
  hrManager: 'Mariana Ospina Restrepo',
  hrTitle: 'Directora de Talento Humano',
}

export const SHIFTS = {
  ADM: { id: 'ADM', name: 'Administrativo', start: '08:00', end: '17:00', days: [1, 2, 3, 4, 5], color: '#6366f1' },
  A: { id: 'A', name: 'Turno A · Mañana', start: '06:00', end: '14:00', days: [1, 2, 3, 4, 5, 6], color: '#0ea5e9' },
  B: { id: 'B', name: 'Turno B · Tarde', start: '14:00', end: '22:00', days: [1, 2, 3, 4, 5, 6], color: '#f59e0b' },
  C: { id: 'C', name: 'Turno C · Noche', start: '22:00', end: '06:00', days: [0, 1, 2, 3, 4], color: '#8b5cf6' },
  F: { id: 'F', name: 'Fin de semana', start: '07:00', end: '19:00', days: [0, 5, 6], color: '#10b981' },
}

export const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export const REQUEST_TYPES = {
  vacaciones: { label: 'Vacaciones', color: 'sky' },
  permiso: { label: 'Permiso', color: 'violet' },
  licencia: { label: 'Licencia no remunerada', color: 'rose' },
  horas_extra: { label: 'Horas extra', color: 'amber' },
  prestamo: { label: 'Préstamo', color: 'emerald' },
}

export const DOC_TYPES = {
  certificado: 'Certificado laboral',
  desprendible: 'Desprendible de pago',
  ingresos: 'Certificado de ingresos y retenciones',
  cesantias: 'Carta retiro de cesantías',
  vacaciones_cert: 'Constancia de vacaciones',
}
