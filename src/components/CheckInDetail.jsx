import { ShieldCheck, ShieldAlert, Camera } from 'lucide-react'
import { Avatar, Button, Modal } from './ui'
import { GeoMap } from './CheckInModal'
import { SEDES } from '../data/config'
import { fmtCoord, fmtDist } from '../lib/geo'
import { fmtDay, fmtTime, cx } from '../lib/format'

/** Chip compacto con el resultado de la verificación GPS de la entrada. */
export function GeoBadge({ geo, onClick, className }) {
  if (!geo) return <span className="text-xs text-slate-400">—</span>
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', geo.inside ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200', onClick && 'hover:brightness-95', className)}
    >
      {geo.inside ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
      {geo.inside ? 'En sede' : `Fuera · ${fmtDist(geo.dist)}`}
      <Camera size={11} className="opacity-60" />
    </Tag>
  )
}

/** Foto de entrada: real (dataURL) o placeholder para los registros demo. */
export function CheckInPhoto({ photo, emp, className }) {
  if (photo && photo !== 'seed') return <img src={photo} alt={`Foto de entrada de ${emp.name}`} className={cx('object-cover', className)} />
  return (
    <div className={cx('grid place-items-center', className)} style={{ background: `linear-gradient(135deg, #312e81, ${emp.color})` }}>
      <Avatar emp={emp} size={72} ring />
    </div>
  )
}

/** Detalle de la verificación de entrada (foto + mapa) para Talento Humano. */
export default function CheckInDetail({ rec, emp, onClose }) {
  if (!rec) return null
  const { geo } = rec
  const sede = SEDES[geo.sede || rec.sede]
  return (
    <Modal open onClose={onClose} title="Verificación de entrada" subtitle={`${emp.name} · ${fmtDay(rec.date)} · ${fmtTime(rec.in)}`} footer={<Button variant="secondary" onClick={onClose}>Cerrar</Button>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="label">Fotografía</span>
          <CheckInPhoto photo={rec.photo} emp={emp} className="aspect-[4/3] w-full rounded-2xl" />
        </div>
        <div>
          <span className="label">Ubicación GPS</span>
          <GeoMap geo={geo} className="aspect-[4/3]" />
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-slate-50 p-3 text-xs">
        <dt className="text-slate-500">Sede declarada</dt><dd className="text-right font-semibold">{sede.name}</dd>
        <dt className="text-slate-500">Resultado</dt>
        <dd className={cx('text-right font-semibold', geo.inside ? 'text-emerald-600' : 'text-rose-600')}>{geo.inside ? 'Dentro del perímetro' : 'Fuera del perímetro'}</dd>
        <dt className="text-slate-500">Distancia a la sede</dt><dd className="tabular text-right font-semibold">{fmtDist(geo.dist)} (radio {sede.radius} m)</dd>
        <dt className="text-slate-500">Precisión</dt><dd className="tabular text-right font-semibold">±{geo.acc} m</dd>
        <dt className="text-slate-500">Coordenadas</dt><dd className="tabular truncate text-right font-semibold">{fmtCoord(geo)}</dd>
      </dl>
    </Modal>
  )
}
