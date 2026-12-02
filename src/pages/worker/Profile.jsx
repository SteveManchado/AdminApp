import { Mail, Phone, Building2, CalendarDays, BadgeCheck, HeartPulse, PiggyBank, Landmark, Clock3 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { Avatar, Badge, Card, CardHeader } from '../../components/ui'
import { SHIFTS } from '../../data/config'
import { fmtDate, money } from '../../lib/format'

export function InfoGrid({ items }) {
  return (
    <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 sm:p-5">
      {items.map(([Icon, k, v]) => (
        <div key={k} className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={16} /></span>
          <div className="min-w-0">
            <p className="text-xs text-slate-500">{k}</p>
            <p className="truncate text-sm font-semibold text-ink">{v}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function WorkerProfile() {
  const { me } = useApp()
  const years = ((Date.now() - new Date(me.hireDate)) / (365.25 * 86400000)).toFixed(1)
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#1e1b4b] via-brand-700 to-violet-600 sm:h-28" />
        <div className="-mt-10 flex flex-col items-center gap-3 px-5 pb-5 text-center sm:flex-row sm:items-end sm:text-left">
          <div className="rounded-full ring-4 ring-white"><Avatar emp={me} size={84} /></div>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold text-ink">{me.name}</h1>
            <p className="text-sm text-slate-500">{me.position} · {me.area}</p>
          </div>
          <div className="flex gap-2">
            <Badge tone="emerald" dot>Activo</Badge>
            <Badge tone="brand">{years} años en la empresa</Badge>
          </div>
        </div>
      </Card>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Información personal" />
          <InfoGrid items={[[BadgeCheck, 'Documento', `C.C. ${me.document}`], [Mail, 'Correo', me.email], [Phone, 'Celular', me.phone], [Building2, 'Sede', 'Bogotá · Montevideo']]} />
        </Card>
        <Card>
          <CardHeader title="Contrato y nómina" />
          <InfoGrid items={[[CalendarDays, 'Fecha de ingreso', fmtDate(me.hireDate)], [BadgeCheck, 'Tipo de contrato', me.contract], [Landmark, 'Salario básico', money(me.salary)], [Clock3, 'Turno', SHIFTS[me.shift].name], [HeartPulse, 'EPS', me.eps], [PiggyBank, 'Fondo de pensiones', me.afp], [Landmark, 'Cuenta de nómina', `${me.bank} ${me.account}`], [CalendarDays, 'Vacaciones disponibles', `${me.vacationBalance} días`]]} />
        </Card>
      </div>
    </div>
  )
}
