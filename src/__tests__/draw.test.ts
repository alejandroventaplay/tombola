import { describe, expect, it } from 'vitest'
import { aplicar, disponibles, emptyDraw, ronda, schedule } from '../game/draw'

const ids = Array.from({ length: 10 }, (_, i) => 'p' + i)
let seed = 1
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('sorteo', () => {
  it('los 3 primeros se van al agua, el cuarto gana y salen 2 suplentes distintos', () => {
    let s = emptyDraw()
    for (const id of ['p1', 'p2', 'p3']) {
      expect(ronda(s, 3)).toBe('agua')
      s = aplicar(s, id, ids, 3, 2, rand)
    }
    expect(s.out).toEqual(['p1', 'p2', 'p3'])
    expect(ronda(s, 3)).toBe('ganador')
    s = aplicar(s, 'p4', ids, 3, 2, rand)
    expect(s.winner).toBe('p4')
    expect(s.suplentes).toHaveLength(2)
    expect(new Set([...s.out, s.winner, ...s.suplentes]).size).toBe(6)
    expect(ronda(s, 3)).toBe('terminado')
    expect(aplicar(s, 'p5', ids, 3, 2, rand)).toBe(s)
  })

  it('nadie sale dos veces', () => {
    const s = { out: ['p1', 'p2'], winner: 'p3', suplentes: ['p4'] }
    expect(disponibles(ids, s)).toEqual(['p0', 'p5', 'p6', 'p7', 'p8', 'p9'])
  })

  it('con pocos participantes los suplentes se cortan sin fallar', () => {
    const s = aplicar({ out: ['a', 'b', 'c'], winner: null, suplentes: [] }, 'd', ['a', 'b', 'c', 'd', 'e'], 3, 2, rand)
    expect(s.suplentes).toEqual(['e'])
  })

  it('la curva del giro arranca, va a tope y frena en unos 9 segundos', () => {
    const d = schedule()
    expect(d).toHaveLength(64)
    expect(d[0]).toBe(200)
    expect(Math.min(...d)).toBe(45)
    expect(d[63]).toBeCloseTo(665)
    const total = d.reduce((a, b) => a + b, 0)
    expect(total).toBeGreaterThan(8000)
    expect(total).toBeLessThan(10500)
  })
})
