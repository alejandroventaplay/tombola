import { useEffect, useRef, useState } from 'react'
import { EVENTO } from '../config'
import { Ampolletas, Avion, Confeti, Header, nombreEnDosLineas } from '../components/ui'
import * as sfx from '../services/sound'

const ABC = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'

/** Arma el destino letra a letra como un tablero de aeropuerto (tiempos del diseño: 85 ms por cuadro, una letra cada 3). */
function useRevelacion(objetivo: string) {
  const [tick, setTick] = useState(0)
  const [resueltas, setResueltas] = useState(0)
  const st = useRef({ tick: 0, resueltas: 0 })
  useEffect(() => {
    const largo = objetivo.length
    const id = setInterval(() => {
      const s = st.current
      if (s.resueltas >= largo) {
        clearInterval(id)
        return
      }
      s.tick++
      if (s.tick > 18 && s.tick % 3 === 0) {
        s.resueltas++
        sfx.flap()
        if (s.resueltas >= largo) {
          setTimeout(() => sfx.stamp(), 120)
          setTimeout(() => sfx.fanfare(), 350)
        }
      }
      setTick(s.tick)
      setResueltas(s.resueltas)
    }, 85)
    return () => clearInterval(id)
  }, [objetivo])
  return { tick, resueltas, listo: resueltas >= objetivo.length }
}

/** 5 · Ganador: atardecer naranjo, confeti, el destino se arma en el pase y cae el timbre «¡Buen viaje!». */
export function Ganador({ ganador, suplentes, sorteados }: { ganador: string; suplentes: string[]; sorteados: number }) {
  const destino = EVENTO.destino
  const { tick, resueltas, listo } = useRevelacion(destino)
  const lineas = nombreEnDosLineas(ganador)

  return (
    <div className="screen" style={{ background: 'linear-gradient(180deg, #FF7A3D 0%, #FF4612 38%, #B32C06 100%)', color: '#FFFFFF' }}>
      <Header tono="noche" paso="¡Tenemos ganador!" />
      <Ampolletas top={146} colores={['#FFF4C2']} clase="bulb-calido" size={14} paso={0.11} />
      <Avion size={90} color="#FFFFFF" className="fly" style={{ position: 'absolute', top: 220, left: 0, opacity: 0.5 }} />

      <div className="rise" style={{ position: 'absolute', left: 0, right: 0, top: 196, textAlign: 'center', fontFamily: 'var(--display)', fontSize: 72, textTransform: 'uppercase', color: '#FFF4C2' }}>
        ¡Felicitaciones!
      </div>

      <div style={{ position: 'absolute', left: '50%', top: 310, transform: 'translateX(-50%)', width: 1640, height: 520, display: 'flex', borderRadius: 32, overflow: 'hidden', background: '#FFFDF4', color: '#1E2A36', boxShadow: '0 40px 90px -30px rgba(60, 10, 0, .7)' }}>
        <div style={{ flex: 1, minWidth: 0, padding: '40px 50px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: 0.5, color: '#6B7A1E' }}>PASE DE ABORDAJE · {EVENTO.titulo.toUpperCase()}</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#4A5560' }}>{EVENTO.premio.toUpperCase()}</span>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#4A5560', marginBottom: 12 }}>Destino</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {destino.split('').map((t, i) => {
                if (t === ' ') return <div key={i} style={{ width: 64, height: 98 }} />
                const ok = i < resueltas
                return (
                  <div
                    key={i + (ok ? 'ok' : '')}
                    className={ok ? 'done' : 'spin'}
                    style={{ width: 64, height: 98, borderRadius: 10, background: '#1E2A36', color: ok ? '#C5CF3B' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 64, lineHeight: 1, position: 'relative', boxShadow: 'inset 0 -8px 0 rgba(0,0,0,.2)' }}
                  >
                    {ok ? t : ABC[(i * 7 + tick * 5 + i * tick) % ABC.length]}
                    <span style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 2, background: 'rgba(0,0,0,.45)' }} />
                  </div>
                )
              })}
            </div>
            <div style={{ height: 64, marginTop: 16 }}>
              {listo && (
                <span className="rise" style={{ fontFamily: 'var(--display)', fontSize: 54, textTransform: 'uppercase', color: '#FF4612' }}>
                  {EVENTO.pais}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16, borderTop: '2px dashed #E0D6B4', paddingTop: 18 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#4A5560' }}>Pasajeros</div>
              <div style={{ fontFamily: 'var(--display)', fontSize: 36 }}>2</div>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#4A5560' }}>Sorteados</div>
              <div style={{ fontFamily: 'var(--display)', fontSize: 36 }}>{sorteados} participantes</div>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#4A5560' }}>Suplentes</div>
              <div style={{ fontSize: 22, fontWeight: 800, paddingTop: 6 }}>{suplentes.length ? suplentes.join(' · ') : '—'}</div>
            </div>
          </div>
        </div>
        <div style={{ width: 520, flex: 'none', borderLeft: '5px dashed #FFFDF4', background: '#1E2A36', color: '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 54, background: 'repeating-linear-gradient(90deg, #3A4654 0 40px, #E8D98A 40px 60px)' }} />
          <div style={{ flex: 1, padding: '34px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#C5CF3B' }}>PASAJERO(A)</span>
            <div style={{ fontFamily: 'var(--display)', fontSize: lineas.some((l) => l.length > 9) ? 78 : 96, lineHeight: 0.95, textTransform: 'uppercase', overflowWrap: 'anywhere' }}>
              {lineas.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
            <span style={{ fontSize: 20, color: '#C9D2DB' }}>y su acompañante</span>
          </div>
        </div>
        {listo && (
          <div className="stamp" style={{ position: 'absolute', right: 580, top: 34, border: '6px solid #FF4612', color: '#FF4612', borderRadius: 14, padding: '6px 22px', fontFamily: 'var(--display)', fontSize: 50, textTransform: 'uppercase', background: 'rgba(255,253,244,.92)' }}>
            ¡Buen viaje!
          </div>
        )}
      </div>

      <Confeti n={80} colores={['#FFFFFF', '#C5CF3B', '#E1D640', '#1E2A36', '#0E8FD3', '#FFF4C2']} clase="conf-ganador" redondos base={3.2} rango={0.7} retraso={0.3} />

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', fontSize: 30, fontWeight: 800, color: '#FFF4C2' }}>Gracias a todos por participar · ¡a disfrutar el día de campo!</div>
    </div>
  )
}
