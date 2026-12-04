import { useState, type CSSProperties, type ReactNode } from 'react'
import { modoLista, type Participante } from '../services/participantes'

export type Pantalla = 'inscripcion' | 'envivo' | 'sorteo' | 'agua' | 'ganador'

const btn = (activo = false): CSSProperties => ({
  minHeight: 44,
  padding: '0 14px',
  borderRadius: 10,
  border: activo ? '0' : '2px solid #5E7D68',
  background: activo ? '#C5CF3B' : 'transparent',
  color: activo ? '#10301C' : '#FFFFFF',
  fontSize: 16,
  fontWeight: 800,
})

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#C5CF3B' }}>{titulo}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{children}</div>
    </section>
  )
}

/** Botón que pide un segundo clic antes de una acción que no se puede deshacer. */
function Confirmar({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armado, setArmado] = useState(false)
  return (
    <button
      type="button"
      style={{ ...btn(), borderColor: armado ? '#FF4612' : '#5E7D68', color: armado ? '#FF8A66' : '#FFFFFF' }}
      onClick={() => {
        if (armado) {
          setArmado(false)
          onConfirm()
        } else {
          setArmado(true)
          setTimeout(() => setArmado(false), 4000)
        }
      }}
    >
      {armado ? '¿Seguro? Clic otra vez' : label}
    </button>
  )
}

/** Panel del operador (tecla O). En la pantalla grande no se ve a menos que se abra. */
export function Operador(props: {
  pantalla: Pantalla
  ir: (p: Pantalla) => void
  girar: () => void
  repetir: () => void
  reiniciar: () => void
  demo: boolean
  toggleDemo: () => void
  borrar: () => void
  sonido: boolean
  toggleSonido: () => void
  online: boolean
  local?: boolean
  lista: Participante[]
  ocultar: (id: string, oculto: boolean) => void
  cerrar: () => void
}) {
  const { pantalla, ir, lista } = props
  const cal = lista.filter((p) => p.estado === 'calificado' && !p.oculto).length
  const endpoint = `${location.origin}/api/participantes`
  return (
    <div role="dialog" aria-label="Panel del operador" style={{ position: 'absolute', top: 24, right: 24, bottom: 24, width: 560, zIndex: 50, background: 'rgba(10, 34, 20, .96)', color: '#FFFFFF', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: 'var(--sans)', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontFamily: 'var(--display)', fontSize: 30, textTransform: 'uppercase', fontWeight: 400 }}>Panel del operador</strong>
        <button type="button" style={btn()} onClick={props.cerrar} aria-label="Cerrar panel">
          Cerrar (O)
        </button>
      </div>
      <div style={{ fontSize: 15, color: '#C9D6C6', lineHeight: 1.5 }}>
        {modoLista ? (
          <span>
            <span style={{ color: '#C5CF3B', fontWeight: 800 }}>● Lista fija</span> · {lista.length} participantes · {cal} en la tómbola
          </span>
        ) : (
          <>
            <span style={{ color: props.online ? '#C5CF3B' : '#FF8A66', fontWeight: 800 }}>{props.local ? '● Modo demo (sin servidor, datos en este navegador)' : props.online ? '● Conectado' : '● Sin conexión con el servidor'}</span> · {lista.length} participantes · {cal} en la tómbola
            <br />
            CRM → <code style={{ color: '#FFFFFF' }}>POST {endpoint}</code>
          </>
        )}
      </div>
      <Seccion titulo="Pantalla">
        {!modoLista && <button type="button" style={btn(pantalla === 'inscripcion')} onClick={() => ir('inscripcion')}>1 · Inscripción</button>}
        <button type="button" style={btn(pantalla === 'envivo')} onClick={() => ir('envivo')}>{modoLista ? '1 · Participantes' : '2 · En vivo'}</button>
        <button type="button" style={btn(pantalla === 'sorteo' || pantalla === 'agua')} onClick={() => ir('sorteo')}>3 · Sorteo</button>
        <button type="button" style={btn(pantalla === 'ganador')} onClick={() => ir('ganador')}>4 · Ganador</button>
      </Seccion>
      <Seccion titulo="Sorteo">
        <button type="button" style={{ ...btn(true), background: '#FF4612', color: '#FFFFFF' }} onClick={props.girar}>Girar (Espacio)</button>
        <button type="button" style={btn()} onClick={props.repetir}>Repetir revelación (V)</button>
        <Confirmar label="Reiniciar sorteo" onConfirm={props.reiniciar} />
      </Seccion>
      <Seccion titulo="Ensayo y ajustes">
        {!modoLista && <button type="button" style={btn(props.demo)} onClick={props.toggleDemo}>{props.demo ? 'Simulación activa (D)' : 'Simular participantes (D)'}</button>}
        <button type="button" style={btn(props.sonido)} onClick={props.toggleSonido}>{props.sonido ? 'Sonido activo (M)' : 'Sonido apagado (M)'}</button>
        <button type="button" style={btn()} onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})}>Pantalla completa (F)</button>
        {!modoLista && <Confirmar label="Borrar participantes" onConfirm={props.borrar} />}
      </Seccion>
      <section style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#C5CF3B' }}>{modoLista ? '¿Alguien no vino? Ocúltalo de la pantalla y del sorteo' : 'Moderación · ocultar un nombre de la pantalla y del sorteo'}</h3>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, paddingRight: 6 }}>
          {lista.length === 0 && <span style={{ color: '#9FB5A6' }}>Sin participantes todavía.</span>}
          {lista.map((p) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,.08)', opacity: p.oculto ? 0.5 : 1 }}>
              <span style={{ flex: 1, textDecoration: p.oculto ? 'line-through' : 'none' }}>{p.nombre}</span>
              <span style={{ fontSize: 13, color: p.estado === 'calificado' ? '#C5CF3B' : '#9FB5A6' }}>{modoLista ? (p.empresa === 'Repex' ? 'Reparación Express' : 'Auxilia') : p.estado === 'calificado' ? 'en la tómbola' : p.estado === 'respondiendo' ? `respondiendo ${p.pregunta ?? ''}` : 'no califica'}</span>
              <button type="button" style={{ ...btn(), minHeight: 32, fontSize: 13 }} onClick={() => props.ocultar(p.id, !p.oculto)}>
                {p.oculto ? 'Mostrar' : 'Ocultar'}
              </button>
            </div>
          ))}
        </div>
      </section>
      <div style={{ fontSize: 13, color: '#9FB5A6' }}>Atajos: → avanzar · ← volver · 1 2 3 4 pantallas · Espacio girar · V repetir revelación{modoLista ? '' : ' · D simular'} · M sonido · F pantalla completa · O este panel</div>
    </div>
  )
}
