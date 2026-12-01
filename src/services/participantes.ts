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
        const r = await fetch('/api/participantes', { cache: 'no-store' })
        if (!r.ok) throw new Error(String(r.status))
        const j = (await r.json()) as { participantes: Participante[] }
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

  return { lista, online, eventos }
}

export async function enviar(body: unknown) {
  await fetch('/api/participantes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

export async function ocultar(id: string, oculto: boolean) {
  await fetch('/api/participantes/ocultar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, oculto }) })
}

export async function borrarTodo() {
  await fetch('/api/participantes?confirmar=BORRAR', { method: 'DELETE' })
}
