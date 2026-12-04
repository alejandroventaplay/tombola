import { useLayoutEffect, useRef, useState } from 'react'
import { EVENTO } from '../config'
import { Gota, Header, display } from '../components/ui'
import type { Participante } from '../services/participantes'

const COLOR = {
  Auxilia: { bg: '#C5CF3B', fg: '#1E2A36' },
  Repex: { bg: '#1E2A36', fg: '#FFFFFF' },
} as const

/**
 * 2 · Participantes (modo lista, 4-dic): la lista fija completa, todos ya en la tómbola, por empresa.
 * Misma estética que «En vivo» pero sin QR ni estados: aquí nadie responde preguntas.
 */
export function Participantes({ lista }: { lista: Participante[] }) {
  const visibles = lista.filter((p) => !p.oculto)
  const aux = visibles.filter((p) => p.empresa !== 'Repex').length
  const rep = visibles.length - aux
  const total = Math.max(1, visibles.length)

  // La grilla muestra a todos: si no caben, la letra se achica hasta que entren.
  const caja = useRef<HTMLDivElement>(null)
  const [fs, setFs] = useState(22)
  useLayoutEffect(() => setFs(22), [visibles.length])
  useLayoutEffect(() => {
    const el = caja.current
    if (el && el.scrollHeight > el.clientHeight + 1 && fs > 12) setFs((f) => f - 1)
  }, [fs, visibles.length])

  const cinta = [
    `¡Todos adentro! ${visibles.length} nombres en la tómbola`,
    `Los ${EVENTO.agua} primeros se van al agua · el ${EVENTO.agua + 1}.º gana`,
    `Se sortean ${EVENTO.premio.toLowerCase()} a un destino sorpresa`,
  ]

  return (
    <div className="screen" style={{ background: '#FBF7E8', color: '#1E2A36' }}>
      <Header tono="dia" paso="Participantes" />
      <div style={{ position: 'absolute', left: 72, right: 116, top: 156, bottom: 92, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 36 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22 }}>
            <div className="golpe" style={{ fontFamily: 'var(--display)', fontSize: 150, lineHeight: 0.85 }}>{visibles.length}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#4E6B12', paddingBottom: 6 }}>en la<br />tómbola</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 12, paddingBottom: 8 }}>
            <div style={{ height: 22, borderRadius: 22, background: '#EDE6CC', display: 'flex', overflow: 'hidden' }}>
              <div style={{ width: `${(aux / total) * 100}%`, background: COLOR.Auxilia.bg, transition: 'width .6s ease' }} />
              <div style={{ width: `${(rep / total) * 100}%`, background: COLOR.Repex.bg, transition: 'width .6s ease' }} />
            </div>
            <div style={{ display: 'flex', gap: 30, fontSize: 22 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><i style={{ width: 16, height: 16, borderRadius: 8, background: COLOR.Auxilia.bg }} /><b>{aux}</b> Auxilia</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><i style={{ width: 16, height: 16, borderRadius: 8, background: COLOR.Repex.bg }} /><b>{rep}</b> Reparación Express</span>
            </div>
          </div>
          <div style={{ width: 560, background: '#1E2A36', color: '#FFFFFF', borderRadius: 26, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: 14, background: 'repeating-linear-gradient(90deg, #3A4654 0 34px, #E8D98A 34px 50px)' }} />
            <div style={{ flex: 1, padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {Array.from({ length: EVENTO.agua }, (_, k) => (
                  <Gota key={k} llena={false} w={34} h={44} />
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ ...display, fontSize: 34, lineHeight: 1 }}>{EVENTO.agua} al agua · el {EVENTO.agua + 1}.º gana</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#C5CF3B' }}>PREMIO SORPRESA · 2 PASAJES</span>
              </div>
            </div>
          </div>
        </div>
        <div ref={caja} style={{ flex: 1, minHeight: 0, background: '#FFFDF4', borderRadius: 26, padding: 22, display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: Math.round(fs * 0.4), overflow: 'hidden', boxShadow: 'inset 0 0 0 2px #EDE6CC' }}>
          {visibles.map((p, i) => {
            const c = COLOR[p.empresa ?? 'Auxilia']
            return (
              <span
                key={p.id}
                className="pop"
                style={{ display: 'inline-flex', alignItems: 'center', fontSize: fs, fontWeight: 800, padding: `${Math.round(fs * 0.4)}px ${Math.round(fs * 0.75)}px`, borderRadius: 40, background: c.bg, color: c.fg, animationDelay: `${Math.min(i, 60) * 0.012}s` }}
              >
                {p.nombre}
              </span>
            )
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 64, background: '#2E6B3F', color: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <div className="tick" style={{ display: 'flex', gap: 60, whiteSpace: 'nowrap', fontSize: 24, fontWeight: 600, paddingLeft: 40 }}>
          {[...cinta, ...cinta].map((t, i) => (
            <span key={i}>
              <b style={{ color: '#C5CF3B' }}>●</b> {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
