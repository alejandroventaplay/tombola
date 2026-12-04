import { useEffect, useRef, useState } from 'react'
import { EVENTO } from '../config'
import { Ampolletas, Confeti, Gota, Header, display } from '../components/ui'
import { pick, schedule } from '../game/draw'
import type { Etapa } from '../services/control'
import * as sfx from '../services/sound'

export interface Candidato {
  id: string
  nombre: string
}

type Fase = 'idle' | 'spin' | 'agua' | 'win'

/* Misma curva del diseño, partida en tres: arranque, a tope (lo que dure, hasta que el control diga «parar») y frenado. */
const CURVA = schedule()
const N = CURVA.length
const ARRANQUE = CURVA.filter((_, k) => k / (N - 1) < 0.15)
const TOPE = 45
const FRENADO = CURVA.filter((_, k) => k / (N - 1) >= 0.45)

/**
 * 3 · Sorteo: atardecer, luces, pista de ajedrez y la tarjeta gigante. «Iniciar» acelera el nombre (borroso y estirado)
 * y lo deja a tope todo lo que haga falta; «Parar» frena con la curva del diseño. Al detenerse avisa el resultado a la App,
 * que decide si se va al agua o gana.
 */
export function Sorteo(props: {
  pool: Candidato[]
  nube: string[]
  aguaHechos: number
  ganador: string | null
  calificados: number
  /** Cambia cada vez que el operador pide iniciar el giro. */
  iniciar: number
  /** Cambia cada vez que el operador pide parar (empieza a frenar). */
  parar: number
  onResultado: (id: string) => void
  onEtapa?: (e: Etapa) => void
  /** Ronda del premio: id elegido en el control (tómbola física). La tómbola gira igual y cae en este nombre. */
  forzado?: string | null
}) {
  const { pool, nube, aguaHechos, ganador, calificados, iniciar, parar, onResultado, onEtapa } = props
  const [fase, setFase] = useState<Fase>(ganador ? 'win' : 'idle')
  const [nombre, setNombre] = useState<string>(ganador ?? '¿Quién viaja?')
  const [delay, setDelay] = useState(999)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const last = useRef<string | null>(null)
  const poolRef = useRef(pool)
  poolRef.current = pool
  const handledIni = useRef(iniciar)
  const handledPar = useRef(parar)
  const tramo = useRef<'nada' | 'arranque' | 'tope' | 'frenado'>('nada')
  const paso = useRef(0)
  const etapaRef = useRef(onEtapa)
  etapaRef.current = onEtapa
  const aguaRef = useRef(aguaHechos)
  aguaRef.current = aguaHechos
  const forzadoRef = useRef(props.forzado ?? null)
  forzadoRef.current = props.forzado ?? null
  const resultadoRef = useRef(onResultado)
  resultadoRef.current = onResultado
  const avisar = (e: Etapa) => etapaRef.current?.(e)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
    tramo.current = 'nada'
    sfx.stopRoll()
    etapaRef.current?.('quieta')
  }, [])

  const correr = () => {
    const p = poolRef.current
    if (p.length === 0) {
      tramo.current = 'nada'
      sfx.stopRoll()
      setFase('idle')
      avisar('quieta')
      return
    }
    let d: number
    if (tramo.current === 'arranque') {
      d = ARRANQUE[paso.current++] ?? TOPE
      if (paso.current >= ARRANQUE.length) {
        tramo.current = 'tope'
        avisar('girando')
      }
    } else if (tramo.current === 'tope') d = TOPE
    else if (tramo.current === 'frenado') {
      if (paso.current >= FRENADO.length) {
        tramo.current = 'nada'
        sfx.stopRoll()
        sfx.thump()
        setDelay(999)
        const forzado = aguaRef.current >= EVENTO.agua ? p.find((c) => c.id === forzadoRef.current) : undefined
        const elegido = forzado ?? p.find((c) => c.id === last.current) ?? pick(p)
        setNombre(elegido.nombre)
        setFase(aguaRef.current < EVENTO.agua ? 'agua' : 'win')
        avisar('resultado')
        resultadoRef.current(elegido.id)
        return
      }
      d = FRENADO[paso.current++]
    } else return
    let c = pick(p)
    if (p.length > 1) while (c.id === last.current) c = pick(p)
    last.current = c.id
    setNombre(c.nombre)
    setDelay(d)
    setFase('spin')
    sfx.tick()
    sfx.rollLevel(d < 80 ? 1 : d < 220 ? 0.6 : 0.25)
    timer.current = setTimeout(correr, d)
  }

  // Iniciar: arranca y queda girando a tope hasta que llegue «parar».
  useEffect(() => {
    if (!iniciar || iniciar === handledIni.current) return
    handledIni.current = iniciar
    handledPar.current = parar
    if (tramo.current !== 'nada' || ganador || poolRef.current.length === 0) return
    tramo.current = 'arranque'
    paso.current = 0
    sfx.startRoll()
    avisar('acelerando')
    correr()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iniciar])

  // Parar: desde el arranque o a tope, empieza el frenado (~7 s) y al final sale el nombre.
  useEffect(() => {
    if (!parar || parar === handledPar.current) return
    handledPar.current = parar
    if (tramo.current !== 'arranque' && tramo.current !== 'tope') return
    tramo.current = 'frenado'
    // Si todavía venía acelerando, el frenado parte desde una velocidad parecida (sin saltos).
    paso.current = 0
    avisar('frenando')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parar])

  // Si el sorteo ya tiene ganador (p. ej. al volver a esta pantalla), se muestra fijo en naranjo.
  useEffect(() => {
    if (ganador && fase !== 'spin') {
      setFase('win')
      setNombre(ganador)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ganador])

  const fast = delay < 80
  const mid = delay < 220
  const spinning = fase === 'spin'
  const win = fase === 'win'
  const agua = fase === 'agua'
  const quedan = EVENTO.agua - aguaHechos

  const label = win ? '¡Viaja a un destino sorpresa!' : agua ? '¡Al agua!' : spinning ? 'Girando…' : aguaHechos < EVENTO.agua ? `Sorteo ${aguaHechos + 1} de ${EVENTO.agua + 1}` : '¡Ahora sí, el ganador!'
  const sub = win
    ? 'Felicitaciones · el destino se revela en la siguiente pantalla'
    : agua
      ? quedan > 0
        ? `Este nombre se va al agua. Quedan ${quedan} antes del ganador.`
        : 'Último al agua. ¡El próximo nombre gana!'
      : pool.length === 0
        ? 'Todavía no hay participantes calificados en la tómbola'
        : `${calificados} nombres en la tómbola · los ${EVENTO.agua} primeros se van al agua`

  return (
    <div className="screen" style={{ background: 'radial-gradient(ellipse at 50% 40%, #1C4A2E 0%, #10301C 60%, #0A2214 100%)', color: '#FFFFFF' }}>
      <Header tono="noche" paso="Sorteo" />
      <Ampolletas top={140} colores={['#FF4612', '#E8D98A', '#C5CF3B', '#FFFFFF']} />
      <div className="drift" style={{ position: 'absolute', inset: '180px -80px 220px 0' }}>
        {nube.slice(0, 30).map((t, k) => (
          <span key={k} style={{ position: 'absolute', left: (k * 293) % 1800, top: (k * 157) % 660, ...display, fontSize: 40 + (k % 5) * 16, color: '#FFFFFF', opacity: 0.07, whiteSpace: 'nowrap' }}>
            {t}
          </span>
        ))}
      </div>
      <div style={{ position: 'absolute', left: '-10%', right: '-10%', bottom: -260, height: 520, transform: 'perspective(700px) rotateX(62deg)', backgroundColor: '#F2F2F2', backgroundImage: 'conic-gradient(#141414 25%, #F2F2F2 0 50%, #141414 0 75%, #F2F2F2 0)', backgroundSize: '140px 140px', opacity: 0.9 }} />

      <div style={{ position: 'absolute', left: '50%', top: 210, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 26 }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: '#C5CF3B' }}>Al agua</span>
        {Array.from({ length: EVENTO.agua }, (_, k) => (
          <Gota key={k} llena={k < aguaHechos} />
        ))}
        <span style={{ width: 2, height: 40, background: '#3E6B4C' }} />
        <span style={{ fontSize: 22, fontWeight: 800, color: win ? '#FF4612' : '#9FB5A6' }}>Luego, el ganador</span>
      </div>

      <div style={{ position: 'absolute', left: '50%', top: 320, width: 1440, height: 400, transform: 'translateX(-50%)', borderRadius: 36, background: win ? '#FF4612' : agua ? '#0E8FD3' : '#FFFDF4', boxShadow: '0 0 0 8px rgba(255,255,255,.9), 0 40px 80px -30px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', transition: 'background .25s ease' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 18, background: 'repeating-linear-gradient(90deg, #3A4654 0 64px, #E8D98A 64px 96px)' }} />
        <div
          key={win || agua ? fase + nombre : 'giro'}
          className={win || agua ? 'golpe' : ''}
          style={{
            ...display,
            fontSize: Math.min(168, Math.floor(1300 / (Math.max(1, nombre.length) * 0.48))),
            lineHeight: 1,
            whiteSpace: 'nowrap',
            color: win || agua ? '#FFFFFF' : '#1E2A36',
            filter: `blur(${spinning ? (fast ? 7 : mid ? 2.5 : 0) : 0}px)`,
            transform: `scale(${spinning ? (fast ? 0.82 : mid ? 0.94 : 1.04) : win || agua ? 1.08 : 1}) scaleY(${spinning && fast ? 1.35 : 1})`,
            transition: 'transform .08s linear',
          }}
        >
          {nombre}
        </div>
      </div>
      <div key={label} className={win || agua ? 'golpe' : ''} style={{ position: 'absolute', left: 0, right: 0, top: 752, textAlign: 'center', ...display, fontSize: 64, color: win ? '#FF4612' : agua ? '#5CC3F5' : '#C5CF3B' }}>
        {label}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 836, textAlign: 'center', fontSize: 26, color: '#DDE7DF' }}>{sub}</div>
      {win && <Confeti n={70} colores={['#FF4612', '#C5CF3B', '#E1D640', '#FFFFFF', '#0E8FD3', '#E8D98A']} clase="conf" />}
    </div>
  )
}
