/**
 * Canal entre la pantalla grande y el control remoto (/control).
 *
 * - Mismo navegador (otra pestaña o ventana): BroadcastChannel, instantáneo y sin servidor.
 * - Otro equipo (el celular del animador en la misma wifi): /api/control del servidor local de Vite
 *   (npm run dev / preview). La pantalla lee los comandos cada 250 ms y publica su estado.
 * Cada comando lleva un id: si llega por los dos caminos se ejecuta una sola vez.
 */
import type { Pantalla } from '../components/Operador'

export type Accion = 'iniciar' | 'parar' | 'ir' | 'revelar' | 'reiniciar' | 'sonido' | 'pantallaCompleta' | 'elegir'
export interface Comando {
  id: string
  accion: Accion
  pantalla?: Pantalla
  /** Con «elegir»: id del ganador que salió de la tómbola física (null = quitar la elección). */
  participante?: string | null
}

/** Etapa de la tómbola en la pantalla. */
export type Etapa = 'quieta' | 'acelerando' | 'girando' | 'frenando' | 'resultado'

export interface EstadoPantalla {
  pantalla: Pantalla
  etapa: Etapa
  ronda: 'agua' | 'ganador' | 'terminado'
  agua: number
  fuera: string[]
  ganador: string | null
  suplentes: string[]
  /** Nombre que acaba de salir (al agua o ganador) mientras la pantalla pasa a la siguiente. */
  ultimo: string | null
  /** Entre que para la tómbola y cambia de pantalla no se puede volver a girar. */
  transicion: boolean
  participantes: number
  /** En la ronda del premio: quiénes pueden ganar, para elegir en el control. */
  disponibles: { id: string; nombre: string }[]
  /** Ganador elegido en el control (tómbola física); la pantalla cae en ese nombre al parar. */
  elegido: { id: string; nombre: string } | null
  sonido: boolean
  enviado: number
}

const CANAL = 'tombola-control'
const bc: BroadcastChannel | null = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CANAL) : null
const nuevoId = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

/* ---------- Pantalla ---------- */

/** Escucha comandos (BroadcastChannel + servidor). Devuelve la función para apagar. */
export function escucharComandos(onComando: (c: Comando) => void): () => void {
  const vistos = new Set<string>()
  const recibir = (c: Comando) => {
    if (!c?.id || vistos.has(c.id)) return
    vistos.add(c.id)
    if (vistos.size > 500) vistos.clear()
    onComando(c)
  }
  const onMsg = (e: MessageEvent) => {
    if (e.data?.tipo === 'comando') recibir(e.data.comando as Comando)
  }
  bc?.addEventListener('message', onMsg)

  let vivo = true
  let seq: number | null = null
  let timer: ReturnType<typeof setTimeout>
  const poll = async () => {
    try {
      const r = await fetch(`/api/control/comandos${seq === null ? '' : `?desde=${seq}`}`, { cache: 'no-store' })
      if (r.status === 404) return // sin servidor (sitio publicado): solo BroadcastChannel
      if (r.ok) {
        const j = (await r.json()) as { seq: number; comandos: (Comando & { seq: number })[] }
        // Al conectar no se ejecutan comandos viejos: solo se toma la posición.
        if (seq !== null) for (const c of j.comandos) recibir(c)
        seq = j.seq
      }
    } catch {
      /* red caída: reintenta */
    }
    if (vivo) timer = setTimeout(poll, 250)
  }
  void poll()
  return () => {
    vivo = false
    clearTimeout(timer)
    bc?.removeEventListener('message', onMsg)
  }
}

let ultimoEstado = ''
let enviando = false
let pendiente: EstadoPantalla | null = null
/** Publica el estado de la pantalla para que el control lo muestre. */
export function publicarEstado(e: Omit<EstadoPantalla, 'enviado'>) {
  const estado: EstadoPantalla = { ...e, enviado: Date.now() }
  bc?.postMessage({ tipo: 'estado', estado })
  const firma = JSON.stringify(e)
  const latido = Date.now() - (pendiente?.enviado ?? 0) > 1500
  if (firma === ultimoEstado && !latido) return
  ultimoEstado = firma
  pendiente = estado
  if (enviando) return
  enviando = true
  const enviar = async () => {
    const body = pendiente
    try {
      await fetch('/api/control/estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    } catch {
      /* sin servidor */
    }
    if (pendiente !== body) return enviar()
    enviando = false
  }
  void enviar()
}

/* ---------- Control ---------- */

export async function enviarComando(accion: Accion, extra: Partial<Comando> = {}) {
  const comando: Comando = { id: nuevoId(), accion, ...extra }
  bc?.postMessage({ tipo: 'comando', comando })
  try {
    await fetch('/api/control/comandos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(comando) })
  } catch {
    /* sin servidor: ya salió por BroadcastChannel */
  }
}

/** Estado de la pantalla visto desde el control: por BroadcastChannel o leyendo el servidor cada 300 ms. */
export function escucharEstado(onEstado: (e: EstadoPantalla) => void): () => void {
  let ultimo = 0
  const recibir = (e: EstadoPantalla) => {
    if (!e || e.enviado < ultimo) return
    ultimo = e.enviado
    onEstado(e)
  }
  const onMsg = (ev: MessageEvent) => {
    if (ev.data?.tipo === 'estado') recibir(ev.data.estado as EstadoPantalla)
  }
  bc?.addEventListener('message', onMsg)
  let vivo = true
  let timer: ReturnType<typeof setTimeout>
  const poll = async () => {
    try {
      const r = await fetch('/api/control/estado', { cache: 'no-store' })
      if (r.ok) {
        const j = (await r.json()) as { estado: EstadoPantalla | null }
        if (j.estado) recibir(j.estado)
      }
    } catch {
      /* reintenta */
    }
    if (vivo) timer = setTimeout(poll, 300)
  }
  void poll()
  return () => {
    vivo = false
    clearTimeout(timer)
    bc?.removeEventListener('message', onMsg)
  }
}
