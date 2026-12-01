import { describe, expect, it } from 'vitest'
import { emptyDb, InputError, normalizarNombre, normalizarTelefono, ocultar, publico, upsert } from '../../server/participantes'

describe('participantes (endpoint del CRM)', () => {
  it('normaliza celulares chilenos y extranjeros', () => {
    expect(normalizarTelefono('+56 9 8123 4567')).toBe('56981234567')
    expect(normalizarTelefono('981234567')).toBe('56981234567')
    expect(normalizarTelefono('81234567')).toBe('56981234567')
    expect(normalizarTelefono('+54 9 11 2345 6789')).toBe('5491123456789')
    expect(() => normalizarTelefono('123')).toThrow(InputError)
  })

  it('limpia y capitaliza nombres', () => {
    expect(normalizarNombre('  camila   ROJAS ')).toBe('Camila Rojas')
    expect(normalizarNombre('josé de la fuente')).toBe('José de la Fuente')
    expect(normalizarNombre('<b>ana</b>')).toBe('Bana/b')
    expect(() => normalizarNombre('   ')).toThrow(InputError)
  })

  it('hace upsert por celular y recuerda cuándo calificó', () => {
    const db = emptyDb()
    const a = upsert(db, { telefono: '981234567', nombre: 'camila rojas', estado: 'respondiendo', pregunta: 1, total: 3 }, new Date('2026-12-05T15:00:00Z'))
    const b = upsert(db, { phone: '+56981234567', status: 'ok' }, new Date('2026-12-05T15:01:00Z'))
    expect(b.id).toBe(a.id)
    expect(b.nombre).toBe('Camila Rojas')
    expect(b.estado).toBe('calificado')
    expect(b.calificadoEn).toBe('2026-12-05T15:01:00.000Z')
    const c = upsert(db, { telefono: '981234567', estado: 'calificado' }, new Date('2026-12-05T15:02:00Z'))
    expect(c.calificadoEn).toBe('2026-12-05T15:01:00.000Z')
    expect(Object.keys(db.participantes)).toHaveLength(1)
  })

  it('rechaza estados desconocidos y nunca expone el celular', () => {
    const db = emptyDb()
    expect(() => upsert(db, { telefono: '981234567', nombre: 'X', estado: 'ganó' })).toThrow(InputError)
    upsert(db, { telefono: '981234567', nombre: 'Ana', estado: 'calificado' })
    const pub = publico(db)
    expect(JSON.stringify(pub)).not.toContain('981234567')
    expect(ocultar(db, pub[0].id, true)).toBe(true)
    expect(publico(db)[0].oculto).toBe(true)
  })
})
