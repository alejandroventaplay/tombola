/**
 * Lógica de participantes, compartida por el servidor local (Vite) y, en el sprint 2, por la función de Vercel.
 * El CRM manda un participante cada vez que cambia su estado; acá se normaliza y se guarda (upsert por celular).
 * La pantalla nunca recibe celulares: solo id (hash corto), nombre y estado.
 */
import { createHash } from 'node:crypto'

export type Estado = 'respondiendo' | 'calificado' | 'no_califica'

export interface Participante {
  id: string
  telefono: string
  nombre: string
  estado: Estado
  pregunta: number | null
  total: number | null
  oculto: boolean
  creado: string
  actualizado: string
  /** Momento en que pasó a «calificado» (para ordenar y marcar «¡Nuevo!»). */
  calificadoEn: string | null
}

export type ParticipantePublico = Omit<Participante, 'telefono'>

export interface Db {
  participantes: Record<string, Participante>
}

export const emptyDb = (): Db => ({ participantes: {} })

const ESTADOS: Record<string, Estado> = {
  respondiendo: 'respondiendo',
  en_curso: 'respondiendo',
  jugando: 'respondiendo',
  pending: 'respondiendo',
  calificado: 'calificado',
  califica: 'calificado',
  ok: 'calificado',
  aprobado: 'calificado',
  qualified: 'calificado',
  no_califica: 'no_califica',
  'no califica': 'no_califica',
  descalificado: 'no_califica',
  fail: 'no_califica',
  rechazado: 'no_califica',
}

const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'van', 'von', 'da', 'do', 'dos'])

export class InputError extends Error {}

export function normalizarTelefono(raw: unknown): string {
  const d = String(raw ?? '').replace(/\D/g, '')
  if (d.length < 8 || d.length > 15) throw new InputError('telefono inválido (8 a 15 dígitos)')
  if (d.length === 9 && d.startsWith('9')) return '56' + d // celular chileno sin código de país
  if (d.length === 8) return '569' + d
  return d
}

/** Nombre de pantalla: limpia espacios, quita caracteres de control, capitaliza y corta en 40. */
export function normalizarNombre(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
  if (!s) throw new InputError('nombre requerido')
  return s
    .split(' ')
    .map((w, i) => {
      const low = w.toLocaleLowerCase('es')
      if (i > 0 && PARTICULAS.has(low)) return low
      return low.charAt(0).toLocaleUpperCase('es') + low.slice(1)
    })
    .join(' ')
}

export function normalizarEstado(raw: unknown): Estado {
  const key = String(raw ?? 'respondiendo').toLowerCase().trim()
  const e = ESTADOS[key]
  if (!e) throw new InputError(`estado inválido: usa respondiendo, calificado o no_califica`)
  return e
}

const num = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 && n < 100 ? Math.round(n) : null
}

export const idDe = (telefono: string) => createHash('sha256').update('tombola:' + telefono).digest('hex').slice(0, 12)

/** Acepta los nombres de campo en español o inglés (telefono/phone, nombre/name, estado/status). */
export function upsert(db: Db, body: Record<string, unknown>, now = new Date()): Participante {
  const telefono = normalizarTelefono(body.telefono ?? body.phone ?? body.celular)
  const id = idDe(telefono)
  const prev = db.participantes[id]
  const nombreRaw = body.nombre ?? body.name
  const nombre = nombreRaw === undefined && prev ? prev.nombre : normalizarNombre(nombreRaw)
  const estado = body.estado === undefined && body.status === undefined && prev ? prev.estado : normalizarEstado(body.estado ?? body.status)
  const iso = now.toISOString()
  const p: Participante = {
    id,
    telefono,
    nombre,
    estado,
    pregunta: num(body.pregunta ?? body.question) ?? prev?.pregunta ?? null,
    total: num(body.total) ?? prev?.total ?? null,
    oculto: prev?.oculto ?? false,
    creado: prev?.creado ?? iso,
    actualizado: iso,
    calificadoEn: estado === 'calificado' ? (prev?.calificadoEn ?? iso) : null,
  }
  db.participantes[id] = p
  return p
}

export function publico(db: Db): ParticipantePublico[] {
  return Object.values(db.participantes)
    .map(({ telefono: _t, ...rest }) => rest)
    .sort((a, b) => b.actualizado.localeCompare(a.actualizado))
}

export function ocultar(db: Db, id: string, oculto: boolean): boolean {
  const p = db.participantes[id]
  if (!p) return false
  p.oculto = oculto
  return true
}
