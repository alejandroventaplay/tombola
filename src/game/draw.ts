/**
 * Sorteo puro (sin React): los primeros N calificados se van al agua, el siguiente gana y luego se sortean suplentes.
 * Un mismo nombre nunca sale dos veces; reiniciar devuelve el estado vacío.
 */
export interface DrawState {
  out: string[]
  winner: string | null
  suplentes: string[]
}

export type Ronda = 'agua' | 'ganador' | 'terminado'

export const emptyDraw = (): DrawState => ({ out: [], winner: null, suplentes: [] })

export function ronda(s: DrawState, agua: number): Ronda {
  if (s.out.length < agua) return 'agua'
  if (!s.winner) return 'ganador'
  return 'terminado'
}

export function disponibles(ids: string[], s: DrawState): string[] {
  const usados = new Set([...s.out, ...(s.winner ? [s.winner] : []), ...s.suplentes])
  return ids.filter((id) => !usados.has(id))
}

export function pick<T>(xs: T[], rand: () => number = Math.random): T {
  return xs[Math.floor(rand() * xs.length) % xs.length]
}

/** Aplica el resultado de un giro. Con el ganador se sortean también los suplentes. */
export function aplicar(s: DrawState, id: string, ids: string[], agua: number, suplentes: number, rand: () => number = Math.random): DrawState {
  const r = ronda(s, agua)
  if (r === 'agua') return { ...s, out: [...s.out, id] }
  if (r === 'ganador') {
    const next: DrawState = { ...s, winner: id }
    let pool = disponibles(ids, next)
    const sup: string[] = []
    while (sup.length < suplentes && pool.length) {
      const x = pick(pool, rand)
      sup.push(x)
      pool = pool.filter((p) => p !== x)
    }
    return { ...next, suplentes: sup }
  }
  return s
}

/** Retardos (ms) de cada paso del giro: arranca, va a tope y frena. Igual al diseño (64 pasos, ~9 s). */
export function schedule(n = 64): number[] {
  const d: number[] = []
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1)
    d.push(t < 0.15 ? 200 - (t / 0.15) * 155 : t < 0.45 ? 45 : 45 + Math.pow((t - 0.45) / 0.55, 3) * 620)
  }
  return d
}
