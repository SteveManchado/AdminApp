import { SEDES } from '../data/config'

const R = 6371000
const rad = (d) => (d * Math.PI) / 180

/** Distancia en metros entre dos coordenadas (haversine). */
export function distance(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Punto desplazado `meters` en dirección `bearing` (grados). */
export function offset({ lat, lng }, meters, bearing) {
  const b = rad(bearing)
  return { lat: lat + (meters * Math.cos(b)) / 111320, lng: lng + (meters * Math.sin(b)) / (111320 * Math.cos(rad(lat))) }
}

export const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`)
export const fmtCoord = (g) => `${g.lat.toFixed(5)}, ${g.lng.toFixed(5)}`

/** Evalúa una ubicación contra el perímetro de la sede. */
export function checkGeo(geo, sedeId) {
  const sede = SEDES[sedeId]
  const dist = distance(geo, sede)
  return { ...geo, sede: sedeId, dist: Math.round(dist), inside: dist <= sede.radius + (geo.acc || 0) * 0.5 }
}
