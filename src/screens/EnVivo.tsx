import { useEffect, useState } from 'react'
import { EVENTO, waLink } from '../config'
import { Header, QR } from '../components/ui'
import type { Evento, Participante } from '../services/participantes'

const VISIBLES = 40
const NUEVO_MS = 3000

/** 2 · En vivo: contador, barra de estados, grilla de personas que entran con rebote y cinta de novedades. */
export function EnVivo({ lista, eventos }: { lista: Participante[]; eventos: Evento[] }) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 500)
    return () => clearInterval(id)
  }, [])

  const visibles = lista.filter((p) => !p.oculto)
  const calificados = visibles.filter((p) => p.estado === 'calificado').length
  const respondiendo = visibles.filter((p) => p.estado === 'respondiendo').length
  const no = visibles.filter((p) => p.estado === 'no_califica').length
  const total = Math.max(1, visibles.length)
  const pct = (n: number) => `${(n / total) * 100}%`
  const orden = [...visibles].sort((a, b) => (b.calificadoEn ?? b.actualizado).localeCompare(a.calificadoEn ?? a.actualizado))
  const resto = orden.length - VISIBLES

  const cinta = eventos.length ? eventos.map((e) => e.texto) : ['Escanea el QR y entra a la tómbola', `Ya son ${visibles.length} participando`, `Se sortean ${EVENTO.premio.toLowerCase()} a un destino sorpresa`]

  return (
    <div className="screen" style={{ background: '#FBF7E8', color: '#1E2A36' }}>
      <Header tono="dia" paso="En vivo" />
      <div style={{ position: 'absolute', left: 72, right: 116, top: 160, bottom: 96, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 470px', gap: 36 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 36 }}>
            <div>
              <div key={calificados} className="golpe" style={{ fontFamily: 'var(--display)', fontSize: 150, lineHeight: 0.85 }}>{calificados}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#4E6B12' }}>en la tómbola</div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 8 }}>
              <div style={{ height: 22, borderRadius: 22, background: '#EDE6CC', display: 'flex', overflow: 'hidden' }}>
                <div style={{ width: pct(calificados), background: '#C5CF3B', transition: 'width .6s ease' }} />
                <div style={{ width: pct(respondiendo), background: '#1E2A36', transition: 'width .6s ease' }} />
                <div style={{ width: pct(no), background: '#D3CBB0', transition: 'width .6s ease' }} />
              </div>
              <div style={{ display: 'flex', gap: 30, fontSize: 22 }}>
                <span><b>{calificados}</b> respondieron todo bien</span>
                <span><b>{respondiendo}</b> respondiendo</span>
                <span style={{ color: '#5D6670' }}><b>{no}</b> no esta vez</span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1, background: '#FFFDF4', borderRadius: 26, padding: 26, display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: 12, overflow: 'hidden', boxShadow: 'inset 0 0 0 2px #EDE6CC' }}>
            {orden.length === 0 && <span style={{ fontSize: 28, color: '#5D6670', padding: 10 }}>Esperando a los primeros participantes… escanea el QR.</span>}
            {orden.slice(0, VISIBLES).map((p, i) => {
              const nuevo = p.estado === 'calificado' && p.calificadoEn && ahora - Date.parse(p.calificadoEn) < NUEVO_MS
              const st =
                p.estado === 'calificado'
                  ? nuevo
                    ? { bg: '#FF4612', fg: '#FFFFFF', border: '0', deco: 'none', cls: 'nuevo' }
                    : { bg: '#C5CF3B', fg: '#1E2A36', border: '0', deco: 'none', cls: 'pop' }
                  : p.estado === 'respondiendo'
                    ? { bg: 'transparent', fg: '#1E2A36', border: '3px dashed #8A8F86', deco: 'none', cls: 'pop' }
                    : { bg: '#EDE6CC', fg: '#6B7178', border: '0', deco: 'line-through', cls: 'pop' }
              const texto = nuevo ? `¡Nuevo! ${p.nombre}` : p.estado === 'respondiendo' && p.pregunta ? `${p.nombre} · ${p.pregunta}/${p.total ?? 3}` : p.nombre
              return (
                <span
                  key={p.id + p.estado + (nuevo ? 'n' : '')}
                  className={st.cls}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 24, fontWeight: 800, padding: '12px 20px', borderRadius: 40, background: st.bg, color: st.fg, border: st.border, textDecoration: st.deco, animationDelay: `${Math.min(i, 10) * 0.04}s` }}
                >
                  {texto}
                </span>
              )
            })}
            {resto > 0 && <span style={{ fontSize: 24, fontWeight: 800, padding: '12px 20px', borderRadius: 40, background: '#1E2A36', color: '#FFFFFF' }}>+{resto} más</span>}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ background: '#1E2A36', color: '#FFFFFF', borderRadius: 26, overflow: 'hidden' }}>
            <div style={{ height: 16, background: 'repeating-linear-gradient(90deg, #3A4654 0 34px, #E8D98A 34px 50px)' }} />
            <div style={{ padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#C5CF3B' }}>PREMIO SORPRESA · 2 PASAJES</span>
              <div style={{ display: 'flex', gap: 5 }}>
                {'R?O?JA?'.split('').map((ch, i) => (
                  <span key={i} className="spin-lento" style={{ width: 50, height: 70, borderRadius: 6, background: '#3A4654', fontFamily: 'var(--display)', fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', animationDelay: `${i * 0.07}s` }}>
                    {ch}
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ background: '#E1D640', color: '#1E2A36', fontWeight: 800, fontSize: 18, padding: '6px 12px', borderRadius: 20 }}>30° de calor</span>
                <span style={{ background: '#C5CF3B', color: '#1E2A36', fontWeight: 800, fontSize: 18, padding: '6px 12px', borderRadius: 20 }}>Se habla portugués</span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1, background: '#FFFFFF', borderRadius: 26, border: '8px solid #FF4612', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 20 }}>
            <QR value={waLink()} size={250} />
            <span style={{ fontFamily: 'var(--display)', fontSize: 36, textTransform: 'uppercase' }}>Aún puedes entrar</span>
          </div>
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

