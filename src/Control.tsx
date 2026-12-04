import { useEffect, useState, type CSSProperties } from 'react'
import { EVENTO } from './config'
import type { Pantalla } from './components/Operador'
import { enviarComando, escucharEstado, type EstadoPantalla } from './services/control'

/*
 * /control — control remoto del animador (celular, tablet u otra ventana).
 * Un botón grande que cambia según el momento: INICIAR → PARAR → (al agua) → INICIAR DE NUEVO → PARAR → … → ganador.
 * La pantalla grande es la dueña del sorteo: aquí solo se mandan comandos y se muestra lo que está pasando allá.
 */

const C = {
  fondo: '#10301C',
  fondo2: '#1C4A2E',
  naranjo: '#FF4612',
  lima: '#C5CF3B',
  crema: '#FFFDF4',
  azul: '#0E8FD3',
  celeste: '#5CC3F5',
  gris: '#9FB5A6',
  tinta: '#1E2A36',
}
const display: CSSProperties = { fontFamily: 'var(--display)', fontWeight: 400, textTransform: 'uppercase', letterSpacing: 0.5 }

const NOMBRE_PANTALLA: Record<Pantalla, string> = {
  inscripcion: 'Inscripción',
  envivo: 'Participantes',
  sorteo: 'Sorteo',
  agua: '¡Al agua!',
  ganador: 'Ganador',
}

/** Para buscar sin importar mayúsculas ni tildes. */
const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

const vibrar = (ms = 30) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* no soportado */
  }
}

export default function Control() {
  const [estado, setEstado] = useState<EstadoPantalla | null>(null)
  const [visto, setVisto] = useState(0)
  const [ahora, setAhora] = useState(() => Date.now())
  const [confirmarReinicio, setConfirmarReinicio] = useState(false)
  const [enviado, setEnviado] = useState<string | null>(null)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    document.title = 'Control · Tómbola'
    let firma = ''
    return escucharEstado((e) => {
      const f = String(e.enviado)
      if (f !== firma) {
        firma = f
        setVisto(Date.now())
      }
      setEstado(e)
    })
  }, [])
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 500)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (!confirmarReinicio) return
    const id = setTimeout(() => setConfirmarReinicio(false), 4000)
    return () => clearTimeout(id)
  }, [confirmarReinicio])
  // Tras mandar un comando, el botón queda «enviando» hasta que la pantalla responde (o 1,5 s).
  useEffect(() => {
    if (!enviado) return
    const id = setTimeout(() => setEnviado(null), 1500)
    return () => clearTimeout(id)
  }, [enviado])
  useEffect(() => setEnviado(null), [estado?.etapa, estado?.pantalla, estado?.transicion])

  const conectado = !!estado && ahora - visto < 4000
  const e = estado

  /* ---------- Botón principal según el momento ---------- */
  type Principal = { texto: string; sub: string; color: string; fg: string; accion: (() => void) | null }
  let principal: Principal = { texto: 'Esperando la pantalla', sub: 'Abre la tómbola en el notebook del proyector', color: '#2B4A36', fg: C.gris, accion: null }
  if (e && conectado) {
    const n = e.fuera.length
    const ronda = n < e.agua ? `Sorteo ${n + 1} de ${e.agua + 1} · se va al agua` : 'Este nombre gana el premio'
    const iniciar = (texto: string): Principal => ({
      texto,
      sub: ronda,
      color: C.naranjo,
      fg: '#FFFFFF',
      accion: () => {
        vibrar(40)
        setEnviado('iniciar')
        void enviarComando('iniciar')
      },
    })
    if (e.etapa === 'acelerando' || e.etapa === 'girando') {
      principal = {
        texto: 'Parar',
        sub: e.etapa === 'acelerando' ? 'Acelerando… ya puedes parar' : 'Girando a tope · para cuando quieras',
        color: e.ronda === 'ganador' ? C.lima : C.celeste,
        fg: C.tinta,
        accion: () => {
          vibrar(60)
          setEnviado('parar')
          void enviarComando('parar')
        },
      }
    } else if (e.etapa === 'frenando') {
      principal = { texto: 'Frenando…', sub: '¡Atentos al nombre!', color: '#2B4A36', fg: '#FFFFFF', accion: null }
    } else if (e.transicion) {
      const gano = e.ronda === 'terminado'
      principal = {
        texto: gano ? '¡Ganador!' : '¡Al agua!',
        sub: e.ultimo ?? '',
        color: gano ? C.naranjo : C.azul,
        fg: '#FFFFFF',
        accion: null,
      }
    } else if (e.ronda === 'terminado') {
      principal =
        e.pantalla === 'ganador'
          ? {
              texto: 'Repetir revelación',
              sub: `Ganador: ${e.ganador ?? ''}`,
              color: C.lima,
              fg: C.tinta,
              accion: () => {
                vibrar()
                void enviarComando('revelar')
              },
            }
          : {
              texto: 'Ver el destino',
              sub: `Ganador: ${e.ganador ?? ''}`,
              color: C.naranjo,
              fg: '#FFFFFF',
              accion: () => {
                vibrar()
                void enviarComando('ir', { pantalla: 'ganador' })
              },
            }
    } else if (e.ronda === 'ganador' && !e.elegido) {
      principal = { texto: 'Elige al ganador', sub: 'Busca arriba el nombre que salió de la tómbola física', color: '#2B4A36', fg: '#FFFFFF', accion: null }
    } else if (e.ronda === 'ganador' && e.elegido) {
      principal = { ...iniciar('Iniciar · el premio'), sub: `Caerá en ${e.elegido.nombre}` }
    } else {
      principal = iniciar(n === 0 ? 'Iniciar' : 'Iniciar de nuevo')
    }
    if (e.ronda === 'ganador' && e.elegido && (e.etapa === 'acelerando' || e.etapa === 'girando')) principal = { ...principal, sub: `Caerá en ${e.elegido.nombre} · para cuando quieras` }
    if (e.participantes === 0 && e.ronda !== 'terminado') principal = { ...principal, texto: 'Sin participantes', sub: 'No hay nadie en la tómbola', color: '#2B4A36', fg: C.gris, accion: null }
  }
  const bloqueado = !principal.accion || (!!enviado && principal.texto !== 'Parar')

  const ir = (p: Pantalla) => {
    vibrar()
    void enviarComando('ir', { pantalla: p })
  }
  const btn = (activo = false): CSSProperties => ({
    flex: 1,
    minHeight: 54,
    borderRadius: 16,
    border: 0,
    background: activo ? C.lima : 'rgba(255,255,255,.08)',
    color: activo ? C.tinta : '#FFFFFF',
    fontFamily: 'var(--sans)',
    fontSize: 16,
    fontWeight: 800,
    cursor: 'pointer',
    touchAction: 'manipulation',
  })

  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        background: `radial-gradient(ellipse at 50% 0%, ${C.fondo2} 0%, ${C.fondo} 70%)`,
        color: '#FFFFFF',
        fontFamily: 'var(--sans)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      <div style={{ height: 10, background: 'repeating-linear-gradient(90deg, #3A4654 0 34px, #E8D98A 34px 50px)' }} />
      <div style={{ maxWidth: 520, width: '100%', margin: '0 auto', padding: '18px 18px 28px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ ...display, fontSize: 34, lineHeight: 1 }}>{EVENTO.titulo}</span>
            <span style={{ fontSize: 13, fontWeight: 800, padding: '4px 10px', borderRadius: 20, background: C.lima, color: C.fondo }}>Control</span>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: conectado ? C.lima : '#FF8A66' }}>
            <i style={{ width: 10, height: 10, borderRadius: 5, background: conectado ? C.lima : '#FF8A66', boxShadow: conectado ? `0 0 0 4px rgba(197,207,59,.2)` : 'none' }} />
            {conectado ? 'Pantalla conectada' : 'Sin pantalla'}
          </span>
        </header>

        {/* Lo que se ve ahora en la pantalla grande */}
        <section style={{ background: 'rgba(255,255,255,.06)', borderRadius: 20, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14, color: C.gris, fontWeight: 800 }}>
            <span>EN PANTALLA</span>
            <span>{e ? `${e.participantes} en la tómbola` : ''}</span>
          </div>
          <div style={{ ...display, fontSize: 30, lineHeight: 1 }}>{e ? NOMBRE_PANTALLA[e.pantalla] : '—'}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {Array.from({ length: e?.agua ?? EVENTO.agua }, (_, k) => {
              const nombre = e?.fuera[k]
              return (
                <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 800, padding: '6px 12px', borderRadius: 20, background: nombre ? C.azul : 'transparent', border: nombre ? 0 : `2px dashed ${C.azul}`, color: nombre ? '#FFFFFF' : C.celeste }}>
                  💧 {nombre ?? `Al agua ${k + 1}`}
                </span>
              )
            })}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 800, padding: '6px 12px', borderRadius: 20, background: e?.ganador ? C.naranjo : 'transparent', border: e?.ganador ? 0 : `2px dashed ${C.naranjo}`, color: e?.ganador ? '#FFFFFF' : '#FF8A66' }}>
              ✈ {e?.ganador ?? 'Ganador'}
            </span>
          </div>
        </section>

        {/* Ronda del premio: el ganador sale de la tómbola física y se elige aquí; la pantalla gira igual y cae en ese nombre. */}
        {e && conectado && e.ronda === 'ganador' && !e.transicion && e.etapa !== 'frenando' && (
          <section style={{ background: C.crema, color: C.tinta, borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#B32C06' }}>✈ GANADOR DE LA TÓMBOLA FÍSICA</span>
            {e.elegido ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ ...display, flex: 1, fontSize: 30, lineHeight: 1 }}>{e.elegido.nombre}</span>
                <button
                  type="button"
                  style={{ border: 0, borderRadius: 12, padding: '10px 14px', background: '#EDE6CC', color: C.tinta, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                  onClick={() => {
                    vibrar()
                    setBusca('')
                    void enviarComando('elegir', { participante: null })
                  }}
                >
                  Cambiar
                </button>
              </div>
            ) : (
              <>
                <input
                  value={busca}
                  onChange={(ev) => setBusca(ev.target.value)}
                  placeholder="Escribe nombre o apellido…"
                  autoComplete="off"
                  style={{ width: '100%', fontSize: 18, fontWeight: 600, padding: '12px 14px', borderRadius: 12, border: '2px solid #D3CBB0', background: '#FFFFFF', color: C.tinta, fontFamily: 'var(--sans)', userSelect: 'text', WebkitUserSelect: 'text' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
                  {(() => {
                    const q = normalizar(busca)
                    const lista = q ? e.disponibles.filter((d) => normalizar(d.nombre).includes(q)) : []
                    if (!q) return <span style={{ fontSize: 14, color: '#5D6670' }}>{e.disponibles.length} pueden ganar. Escribe para buscar.</span>
                    if (lista.length === 0) return <span style={{ fontSize: 14, color: '#5D6670' }}>No hay nadie con «{busca}» (los que se fueron al agua no aparecen).</span>
                    return lista.slice(0, 30).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          vibrar(40)
                          void enviarComando('elegir', { participante: d.id })
                        }}
                        style={{ textAlign: 'left', border: 0, borderRadius: 12, padding: '12px 14px', background: '#FBF7E8', boxShadow: 'inset 0 0 0 2px #EDE6CC', color: C.tinta, fontSize: 18, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--sans)' }}
                      >
                        {d.nombre}
                      </button>
                    ))
                  })()}
                </div>
              </>
            )}
          </section>
        )}

        {/* Botón grande */}
        <button
          type="button"
          disabled={bloqueado}
          onClick={() => principal.accion?.()}
          style={{
            flex: 1,
            minHeight: e?.ronda === 'ganador' && !e.elegido ? 150 : 260,
            borderRadius: 32,
            border: 0,
            background: principal.color,
            color: principal.fg,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 20,
            cursor: bloqueado ? 'default' : 'pointer',
            boxShadow: principal.accion ? '0 0 0 6px rgba(255,255,255,.9), 0 24px 50px -20px rgba(0,0,0,.6)' : 'none',
            opacity: bloqueado && principal.accion ? 0.75 : 1,
            transition: 'background .2s ease, transform .1s ease',
            touchAction: 'manipulation',
          }}
          onPointerDown={(ev) => (ev.currentTarget.style.transform = 'scale(.97)')}
          onPointerUp={(ev) => (ev.currentTarget.style.transform = '')}
          onPointerLeave={(ev) => (ev.currentTarget.style.transform = '')}
        >
          <span style={{ ...display, fontSize: principal.texto.length > 12 ? 52 : 78, lineHeight: 0.95, textAlign: 'center' }}>{principal.texto}</span>
          {principal.sub && <span style={{ fontSize: 18, fontWeight: 800, opacity: 0.85, textAlign: 'center' }}>{principal.sub}</span>}
        </button>

        {/* Pantallas */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 800, color: C.gris }}>IR A LA PANTALLA</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={btn(e?.pantalla === 'envivo')} onClick={() => ir('envivo')} disabled={!conectado}>Participantes</button>
            <button type="button" style={btn(e?.pantalla === 'sorteo' || e?.pantalla === 'agua')} onClick={() => ir('sorteo')} disabled={!conectado}>Sorteo</button>
            <button type="button" style={{ ...btn(e?.pantalla === 'ganador'), opacity: e?.ganador ? 1 : 0.4 }} onClick={() => ir('ganador')} disabled={!conectado || !e?.ganador}>Ganador</button>
          </div>
        </section>

        <section style={{ display: 'flex', gap: 8 }}>
          <button type="button" style={btn()} onClick={() => void enviarComando('sonido')} disabled={!conectado}>
            {e?.sonido === false ? '🔇 Sonido apagado' : '🔊 Sonido'}
          </button>
          <button
            type="button"
            style={{ ...btn(), background: confirmarReinicio ? C.naranjo : 'rgba(255,255,255,.08)' }}
            disabled={!conectado}
            onClick={() => {
              if (!confirmarReinicio) return setConfirmarReinicio(true)
              setConfirmarReinicio(false)
              vibrar(80)
              void enviarComando('reiniciar')
            }}
          >
            {confirmarReinicio ? '¿Seguro? Toca otra vez' : '↺ Reiniciar sorteo'}
          </button>
        </section>

        {e?.suplentes && e.suplentes.length > 0 && (
          <div style={{ fontSize: 14, color: C.gris }}>
            <b style={{ color: '#FFFFFF' }}>Suplentes</b> (si el ganador no está): {e.suplentes.join(' · ')}
          </div>
        )}
        <div style={{ fontSize: 12, color: '#6F8A78', textAlign: 'center' }}>Mantén la pantalla grande abierta. Este control solo manda órdenes.</div>
      </div>
    </div>
  )
}
