import { useEffect, useRef, useState } from 'react'
import { modoLista } from '../services/participantes'

/**
 * Pestañas pegadas al borde para avanzar o retroceder el show con un clic (pensadas para la demo y para quien no usa atajos).
 * Viven en los bordes, fuera del contenido de cada pantalla, así no tapan el QR ni la tómbola.
 * Se ven siempre en modo simulación; en el evento real aparecen solo al mover el mouse y se esconden a los 4 s.
 * También responden a → / ← y a los controles de presentación (PageDown / PageUp).
 */
export function Flechas({ siempre, siguiente, onSiguiente, onAnterior, puedeVolver }: { siempre: boolean; siguiente: { corto: string; largo: string } | null; onSiguiente: () => void; onAnterior: () => void; puedeVolver: boolean }) {
  const [mouse, setMouse] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    const move = () => {
      setMouse(true)
      if (t.current) clearTimeout(t.current)
      t.current = setTimeout(() => setMouse(false), 4000)
    }
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointermove', move)
      if (t.current) clearTimeout(t.current)
    }
  }, [])
  const visible = siempre || mouse
  const base = { position: 'absolute', top: '50%', zIndex: 35, transition: 'opacity .3s ease, transform .3s ease', opacity: visible ? 1 : 0, pointerEvents: visible ? 'auto' : 'none', cursor: 'pointer' } as const

  return (
    <>
      {puedeVolver && (
        <button
          type="button"
          aria-label="Volver al paso anterior"
          onClick={onAnterior}
          style={{ ...base, left: 0, marginTop: -60, width: 56, height: 120, borderRadius: '0 60px 60px 0', border: '3px solid rgba(255,255,255,.75)', borderLeft: 0, background: 'rgba(30,42,54,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: visible ? 'none' : 'translateX(-20px)' }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      {siguiente && (
        <button
          type="button"
          aria-label={siguiente.largo}
          title={siguiente.largo}
          onClick={onSiguiente}
          className="pulso-flecha"
          style={{ ...base, right: 0, marginTop: -95, width: 96, height: 190, borderRadius: '95px 0 0 95px', border: '5px solid #FFFFFF', borderRight: 0, background: '#FF4612', color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, paddingLeft: 10, transform: visible ? 'none' : 'translateX(30px)' }}
        >
          <svg className="empuje" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 5l7 7-7 7M12 5l7 7-7 7" />
          </svg>
          <span key={siguiente.corto} className="rise" style={{ fontFamily: 'var(--display)', fontSize: 22, lineHeight: 1, textTransform: 'uppercase', textAlign: 'center' }}>
            {siguiente.corto}
          </span>
        </button>
      )}
    </>
  )
}

/** «¿Empezar de nuevo?»: aparece al pedir «siguiente» en la pantalla del ganador. → o Enter = sí, ← o Esc = no. */
export function Confirmar({ onSi, onNo }: { onSi: () => void; onNo: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="conf-titulo" style={{ position: 'absolute', inset: 0, zIndex: 60, background: 'rgba(16, 48, 28, .82)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="golpe" style={{ width: 860, background: '#FFFDF4', color: '#1E2A36', borderRadius: 32, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,.5)', textAlign: 'center' }}>
        <div style={{ height: 18, background: 'repeating-linear-gradient(90deg, #3A4654 0 64px, #E8D98A 64px 96px)' }} />
        <div style={{ padding: '48px 56px 52px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <h2 id="conf-titulo" style={{ margin: 0, fontFamily: 'var(--display)', fontWeight: 400, fontSize: 76, lineHeight: 1, textTransform: 'uppercase' }}>¿Empezar de nuevo?</h2>
          <p style={{ margin: 0, fontSize: 26, color: '#4A5560' }}>{modoLista ? 'El sorteo vuelve a cero y regresa a la lista de participantes.' : 'El sorteo vuelve a cero y regresa a la pantalla del QR. Los participantes se mantienen.'}</p>
          <div style={{ display: 'flex', gap: 18, marginTop: 14 }}>
            <button type="button" onClick={onNo} style={{ minWidth: 220, minHeight: 72, borderRadius: 18, border: '3px solid #1E2A36', background: 'transparent', color: '#1E2A36', fontSize: 26, fontWeight: 800 }}>
              No, seguir aquí
            </button>
            <button type="button" autoFocus onClick={onSi} style={{ minWidth: 300, minHeight: 72, borderRadius: 18, border: 0, background: '#FF4612', color: '#FFFFFF', fontFamily: 'var(--display)', fontSize: 34, textTransform: 'uppercase' }}>
              Sí, empezar de nuevo
            </button>
          </div>
          <span style={{ fontSize: 18, color: '#4A5560' }}>→ o Enter: sí · ← o Esc: no</span>
        </div>
      </div>
    </div>
  )
}
