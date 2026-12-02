import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, MapPin, Crosshair, Loader2, ShieldCheck, ShieldAlert, LogIn, ImageOff } from 'lucide-react'
import { Button, Modal } from './ui'
import { SEDES } from '../data/config'
import { checkGeo, fmtCoord, fmtDist, offset, distance } from '../lib/geo'
import { initials, cx } from '../lib/format'

/** Foto de demostración cuando el dispositivo no tiene cámara o se negó el permiso. */
function demoPhoto(emp) {
  const cv = document.createElement('canvas')
  cv.width = 320
  cv.height = 240
  const g = cv.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 320, 240)
  grad.addColorStop(0, '#312e81')
  grad.addColorStop(1, emp.color)
  g.fillStyle = grad
  g.fillRect(0, 0, 320, 240)
  g.fillStyle = 'rgba(255,255,255,.18)'
  g.beginPath()
  g.arc(160, 250, 95, Math.PI, 0)
  g.fill()
  g.beginPath()
  g.arc(160, 105, 48, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#fff'
  g.font = 'bold 34px "Plus Jakarta Sans", sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(initials(emp.name), 160, 106)
  return cv.toDataURL('image/jpeg', 0.75)
}

/** Ubicación simulada dentro del perímetro de la sede (modo demostración). */
function demoGeo(sedeId) {
  const s = SEDES[sedeId]
  const p = offset(s, Math.random() * s.radius * 0.5, Math.random() * 360)
  return { lat: p.lat, lng: p.lng, acc: 10 + Math.round(Math.random() * 15), simulated: true }
}

/** Mini mapa esquemático: perímetro de la sede y posición capturada. */
export function GeoMap({ geo, className }) {
  const sede = SEDES[geo.sede]
  const scale = 70 / Math.max(sede.radius * 1.6, Math.min(geo.dist * 1.15, sede.radius * 6))
  const dy = (geo.lat - sede.lat) * 111320
  const dx = (geo.lng - sede.lng) * 111320 * Math.cos((sede.lat * Math.PI) / 180)
  const far = geo.dist > sede.radius * 6
  const k = far ? (sede.radius * 6) / geo.dist : 1
  const x = 100 + dx * k * scale
  const y = 80 - dy * k * scale
  return (
    <svg viewBox="0 0 200 160" className={cx('w-full rounded-xl bg-slate-50', className)} role="img" aria-label={`Ubicación a ${fmtDist(geo.dist)} de ${sede.name}`}>
      <defs>
        <pattern id="gm-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#e2e8f0" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="200" height="160" fill="url(#gm-grid)" />
      <path d="M0 118 C60 100 120 140 200 112" stroke="#e2e8f0" strokeWidth="9" fill="none" />
      <path d="M128 0 L112 160" stroke="#e2e8f0" strokeWidth="7" fill="none" />
      <circle cx="100" cy="80" r={sede.radius * scale} fill={geo.inside ? 'rgba(16,185,129,.12)' : 'rgba(99,102,241,.1)'} stroke={geo.inside ? '#10b981' : '#818cf8'} strokeDasharray="4 3" />
      <circle cx="100" cy="80" r="5" fill={sede.color} stroke="#fff" strokeWidth="2" />
      <line x1="100" y1="80" x2={x} y2={y} stroke="#94a3b8" strokeDasharray="2 3" />
      <circle cx={x} cy={y} r={Math.max(6, (geo.acc || 10) * scale)} fill={geo.inside ? 'rgba(16,185,129,.18)' : 'rgba(244,63,94,.15)'} />
      <circle cx={x} cy={y} r="5" fill={geo.inside ? '#10b981' : '#f43f5e'} stroke="#fff" strokeWidth="2" />
      {far && <text x={x} y={y - 10} textAnchor="middle" fontSize="9" fill="#e11d48" fontWeight="700">{fmtDist(geo.dist)} →</text>}
    </svg>
  )
}

export default function CheckInModal({ open, onClose, onConfirm, emp, sedeId }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [cam, setCam] = useState('idle') // idle | loading | live | error
  const [photo, setPhoto] = useState(null)
  const [gps, setGps] = useState('idle') // idle | loading | ok | error
  const [geo, setGeo] = useState(null)
  const sede = SEDES[sedeId]

  const stopCam = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const startCam = useCallback(async () => {
    setPhoto(null)
    if (!navigator.mediaDevices?.getUserMedia) return setCam('error')
    setCam('loading')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCam('live')
    } catch {
      setCam('error')
    }
  }, [])

  const locate = useCallback(() => {
    setGeo(null)
    if (!navigator.geolocation) return setGps('error')
    setGps('loading')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const real = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }
        // Demo: si el dispositivo está lejos de las sedes (otra ciudad), se simula una ubicación en sede.
        const g = distance(real, SEDES[sedeId]) > 50000 ? demoGeo(sedeId) : real
        setGeo(checkGeo(g, sedeId))
        setGps('ok')
      },
      () => setGps('error'),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 },
    )
  }, [sedeId])

  useEffect(() => {
    if (!open) return
    startCam()
    locate()
    return stopCam
  }, [open, startCam, locate, stopCam])

  // Re-evalúa si cambia la sede
  useEffect(() => {
    if (geo && geo.sede !== sedeId) setGeo(checkGeo(geo, sedeId))
  }, [sedeId, geo])

  const shoot = () => {
    const v = videoRef.current
    const cv = document.createElement('canvas')
    cv.width = 320
    cv.height = 240
    const g = cv.getContext('2d')
    // recorte centrado 4:3 y espejo (cámara frontal)
    const vw = v.videoWidth || 640
    const vh = v.videoHeight || 480
    const sw = Math.min(vw, (vh * 4) / 3)
    const sh = (sw * 3) / 4
    g.translate(320, 0)
    g.scale(-1, 1)
    g.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, 320, 240)
    setPhoto(cv.toDataURL('image/jpeg', 0.7))
    stopCam()
    setCam('idle')
  }

  const retake = () => startCam()
  const ready = photo && geo

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Verificar entrada"
      subtitle={`${sede.name} · ${sede.kind}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant={ready && !geo.inside ? 'warn' : 'primary'} icon={LogIn} disabled={!ready} onClick={() => onConfirm({ photo, geo })}>
            {ready && !geo.inside ? 'Registrar fuera de sede' : 'Confirmar entrada'}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Foto */}
        <div>
          <span className="label"><span className="inline-flex items-center gap-1.5"><Camera size={13} /> 1. Fotografía</span></span>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-900">
            {photo ? (
              <img src={photo} alt="Foto de entrada" className="h-full w-full object-cover" />
            ) : (
              <>
                <video ref={videoRef} autoPlay playsInline muted className={cx('h-full w-full -scale-x-100 object-cover', cam !== 'live' && 'invisible')} />
                {cam === 'loading' && <div className="absolute inset-0 grid place-items-center text-xs text-slate-300"><span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Abriendo cámara…</span></div>}
                {cam === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-slate-300">
                    <ImageOff size={22} />
                    Cámara no disponible o permiso denegado.
                  </div>
                )}
                {cam === 'live' && <div className="pointer-events-none absolute inset-6 rounded-[50%] border-2 border-dashed border-white/50" />}
              </>
            )}
            {photo && <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">✓ Foto capturada</span>}
          </div>
          <div className="mt-2 flex gap-2">
            {photo ? (
              <Button size="sm" variant="secondary" icon={RefreshCw} onClick={retake} className="w-full">Repetir foto</Button>
            ) : cam === 'error' ? (
              <>
                <Button size="sm" variant="secondary" icon={RefreshCw} onClick={startCam} className="flex-1">Reintentar</Button>
                <Button size="sm" variant="soft" onClick={() => setPhoto(demoPhoto(emp))} className="flex-1">Foto demo</Button>
              </>
            ) : (
              <Button size="sm" icon={Camera} onClick={shoot} disabled={cam !== 'live'} className="w-full">Tomar foto</Button>
            )}
          </div>
        </div>

        {/* GPS */}
        <div>
          <span className="label"><span className="inline-flex items-center gap-1.5"><Crosshair size={13} /> 2. Ubicación GPS</span></span>
          {gps === 'ok' && geo ? (
            <>
              <GeoMap geo={geo} className="aspect-[4/3]" />
              <div className={cx('mt-2 flex items-start gap-2 rounded-xl p-2.5 text-xs', geo.inside ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800')}>
                {geo.inside ? <ShieldCheck size={16} className="shrink-0" /> : <ShieldAlert size={16} className="shrink-0" />}
                <div className="min-w-0">
                  <p className="font-bold">{geo.inside ? 'Dentro del perímetro de la sede' : 'Fuera del perímetro de la sede'}</p>
                  <p className="truncate">{fmtDist(geo.dist)} del punto · precisión ±{geo.acc} m</p>
                  <p className="tabular truncate text-[10px] opacity-70">{fmtCoord(geo)}{geo.simulated && ' · ubicación demo'}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              {gps === 'error' ? (
                <>
                  <MapPin size={22} className="text-rose-400" />
                  No pudimos obtener tu ubicación. Activa el GPS y concede el permiso.
                  <div className="mt-1 flex flex-wrap justify-center gap-2">
                    <Button size="sm" variant="secondary" icon={RefreshCw} onClick={locate}>Reintentar</Button>
                    <Button size="sm" variant="soft" onClick={() => { setGeo(checkGeo(demoGeo(sedeId), sedeId)); setGps('ok') }}>Ubicación demo</Button>
                  </div>
                </>
              ) : (
                <><Loader2 size={20} className="animate-spin text-brand-500" /> Obteniendo ubicación…</>
              )}
            </div>
          )}
        </div>
      </div>
      {ready && !geo.inside && (
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">La entrada quedará <b>marcada para revisión</b> de Talento Humano por registrarse fuera de {sede.name}.</p>
      )}
      <p className="mt-3 text-[11px] text-slate-400">La foto y la ubicación se usan solo para verificar el inicio de turno en la sede seleccionada.</p>
    </Modal>
  )
}
