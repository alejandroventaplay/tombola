import { useEffect, useRef, useState } from 'react'

export type Estado = 'respondiendo' | 'calificado' | 'no_califica'
export interface Participante {
  id: string
  nombre: string
  estado: Estado
  pregunta: number | null
  total: number | null
  oculto: boolean
  creado: string
  actualizado: string
  calificadoEn: string | null
}

export interface Evento {
  id: number
  texto: string
}

const POLL_MS = 1500

/*
 * Modo demo sin servidor: si /api/participantes no existe (404, p. ej. el sitio publicado en Vercel antes del sprint 2),
 * la lista vive en el navegador (localStorage) y el simulador escribe ahí. Un servidor caído (error de red, 5xx)
 * NO activa este modo: sigue mostrando «sin conexión» para no esconder una falla el día del evento.
 */
const LOCAL_KEY = 'tombola.participantes.local.v1'
let local = false
export const esLocal = () => local

interface Entrada {
  telefono?: unknown
  nombre?: unknown
  estado?: Estado
  pregunta?: number
  total?: number
}

function leerLocal(): Record<string, Participante> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as Record<string, Participante>
  } catch {
    return {}
  }
}
function guardarLocal(db: Record<string, Participante>) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(db))
  } catch {
    /* sin almacenamiento */
  }
}
/** Id corto sin el celular a la vista (hash simple: es solo para el navegador). */
const idLocal = (tel: string) => {
  let h = 5381
  for (const c of 'tombola:' + tel) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
  return 'l' + h.toString(36)
}
function upsertLocal(body: Entrada) {
  const tel = String(body.telefono ?? '').replace(/\D/g, '')
  if (!tel) return
  const db = leerLocal()
  const id = idLocal(tel)
  const prev = db[id]
  const nombre = typeof body.nombre === 'string' && body.nombre.trim() ? body.nombre.trim().slice(0, 40) : prev?.nombre
  if (!nombre) return
  const estado = body.estado ?? prev?.estado ?? 'respondiendo'
  const iso = new Date().toISOString()
  db[id] = {
    id,
    nombre,
    estado,
    pregunta: body.pregunta ?? prev?.pregunta ?? null,
    total: body.total ?? prev?.total ?? null,
    oculto: prev?.oculto ?? false,
    creado: prev?.creado ?? iso,
    actualizado: iso,
    calificadoEn: estado === 'calificado' ? (prev?.calificadoEn ?? iso) : null,
  }
  guardarLocal(db)
}
const listaLocal = () => Object.values(leerLocal()).sort((a, b) => b.actualizado.localeCompare(a.actualizado))

async function leer(): Promise<Participante[]> {
  if (local) return listaLocal()
  const r = await fetch('/api/participantes', { cache: 'no-store' })
  if (r.status === 404) {
    local = true
    return listaLocal()
  }
  if (!r.ok) throw new Error(String(r.status))
  return ((await r.json()) as { participantes: Participante[] }).participantes
}

/** Lee la lista del servidor cada 1,5 s y arma la cinta de novedades comparando con la lectura anterior. */
export function useParticipantes() {
  const [lista, setLista] = useState<Participante[]>([])
  const [online, setOnline] = useState(true)
  const [eventos, setEventos] = useState<Evento[]>([])
  const prev = useRef<Map<string, Participante> | null>(null)
  const seq = useRef(0)

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      try {
        const j = { participantes: await leer() }
        if (!alive) return
        const before = prev.current
        if (before) {
          const nuevos: Evento[] = []
          for (const p of j.participantes) {
            const b = before.get(p.id)
            const pila = p.nombre.split(' ')[0]
            if (p.oculto) continue
            if (p.estado === 'calificado' && b?.estado !== 'calificado') nuevos.push({ id: ++seq.current, texto: `${p.nombre} entró a la tómbola` })
            else if (!b) nuevos.push({ id: ++seq.current, texto: `${pila} empezó a responder` })
            else if (p.estado === 'respondiendo' && p.pregunta && p.pregunta !== b.pregunta) nuevos.push({ id: ++seq.current, texto: `${pila} va en la pregunta ${p.pregunta}` })
          }
          if (nuevos.length) setEventos((e) => [...nuevos.reverse(), ...e].slice(0, 12))
        }
        prev.current = new Map(j.participantes.map((p) => [p.id, p]))
        setLista(j.participantes)
        setOnline(true)
      } catch {
        if (alive) setOnline(false)
      }
      if (alive) timer = setTimeout(tick, POLL_MS)
    }
    void tick()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])

  return { lista, online, eventos, local: online && local }
}

export async function enviar(body: Entrada) {
  if (!local) {
    const r = await fetch('/api/participantes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    if (r?.status !== 404) return
    local = true
  }
  upsertLocal(body)
}

export async function ocultar(id: string, oculto: boolean) {
  if (local) {
    const db = leerLocal()
    if (db[id]) db[id].oculto = oculto
    guardarLocal(db)
    return
  }
  await fetch('/api/participantes/ocultar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, oculto }) })
}

export async function borrarTodo() {
  if (local) return guardarLocal({})
  await fetch('/api/participantes?confirmar=BORRAR', { method: 'DELETE' })
}
