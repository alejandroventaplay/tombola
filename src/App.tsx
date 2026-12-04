import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EVENTO } from './config'
import { Confirmar, Flechas } from './components/Flechas'
import { Operador, type Pantalla } from './components/Operador'
import { SelloVentaPlay } from './components/SelloVentaPlay'
import { aplicar, disponibles, emptyDraw, ronda, type DrawState } from './game/draw'
import { startDemo } from './services/demo'
import { borrarTodo, modoLista, ocultar, useParticipantes } from './services/participantes'
import * as sfx from './services/sound'
import { AlAgua } from './screens/AlAgua'
import { EnVivo } from './screens/EnVivo'
import { Ganador } from './screens/Ganador'
import { Inscripcion } from './screens/Inscripcion'
import { Participantes } from './screens/Participantes'
import { Sorteo } from './screens/Sorteo'

const DRAW_KEY = modoLista ? 'tombola.sorteo.lista.v1' : 'tombola.sorteo.v1'
/** Primera pantalla del show: en modo lista no hay inscripción (QR), parte en los participantes. */
const INICIO: Pantalla = modoLista ? 'envivo' : 'inscripcion'
const leerSorteo = (): DrawState => {
  try {
    return { ...emptyDraw(), ...JSON.parse(localStorage.getItem(DRAW_KEY) ?? '{}') }
  } catch {
    return emptyDraw()
  }
}

/** Escenario fijo 1920×1080 escalado a la pantalla (sirve en TV, proyector o notebook). */
function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return (
    <div className="viewport">
      <div style={{ width: 1920 * scale, height: 1080 * scale, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="stage" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const { lista, online, eventos, local } = useParticipantes()
  const [pantalla, setPantalla] = useState<Pantalla>(() => {
    const q = new URLSearchParams(location.search).get('pantalla') as Pantalla | null
    return q && !(modoLista && q === 'inscripcion') ? q : INICIO
  })
  const [sorteo, setSorteo] = useState<DrawState>(leerSorteo)
  const [girar, setGirar] = useState(0)
  const [revelar, setRevelar] = useState(0)
  const [panel, setPanel] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [demo, setDemo] = useState(() => new URLSearchParams(location.search).has('demo'))
  const [sonido, setSonido] = useState(true)
  const pendiente = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(DRAW_KEY, JSON.stringify(sorteo))
    } catch {
      /* sin almacenamiento */
    }
  }, [sorteo])

  useEffect(() => (demo ? startDemo() : undefined), [demo])
  useEffect(() => sfx.setMuted(!sonido), [sonido])

  const visibles = useMemo(() => lista.filter((p) => !p.oculto), [lista])
  const calificados = useMemo(() => visibles.filter((p) => p.estado === 'calificado'), [visibles])
  const nombreDe = useCallback((id: string | null) => lista.find((p) => p.id === id)?.nombre ?? '', [lista])
  const ids = calificados.map((p) => p.id)
  const pool = disponibles(ids, sorteo).map((id) => ({ id, nombre: nombreDe(id) }))

  // «Ding» cuando alguien nuevo entra a la tómbola (solo en las pantallas de espera).
  const prevCal = useRef<number | null>(null)
  useEffect(() => {
    if (prevCal.current !== null && calificados.length > prevCal.current && (pantalla === 'envivo' || pantalla === 'inscripcion')) sfx.ding()
    prevCal.current = calificados.length
  }, [calificados.length, pantalla])

  const ir = useCallback((p: Pantalla) => {
    if (pendiente.current) clearTimeout(pendiente.current)
    setPantalla(p)
  }, [])

  const sorteoRef = useRef(sorteo)
  sorteoRef.current = sorteo
  const idsRef = useRef(ids)
  idsRef.current = ids
  const onResultado = useCallback((id: string) => {
    const s = sorteoRef.current
    const r = ronda(s, EVENTO.agua)
    setSorteo(aplicar(s, id, idsRef.current, EVENTO.agua, EVENTO.suplentes))
    if (pendiente.current) clearTimeout(pendiente.current)
    pendiente.current = setTimeout(() => {
      pendiente.current = null
      setPantalla(r === 'agua' ? 'agua' : 'ganador')
    }, r === 'agua' ? 1600 : 2800)
  }, [])

  const accionGirar = useCallback(() => {
    sfx.unlockAudio()
    if (ronda(sorteo, EVENTO.agua) === 'terminado') return
    // Recién paró y va camino a la piscina o al ganador: no se puede girar encima de esa transición.
    if (pendiente.current && pantalla === 'sorteo') return
    if (pantalla !== 'sorteo') {
      if (pendiente.current) clearTimeout(pendiente.current)
      setPantalla('sorteo')
      setTimeout(() => setGirar((g) => g + 1), 450)
    } else setGirar((g) => g + 1)
  }, [pantalla, sorteo])

  /*
   * Demo: en «En vivo» sin nadie todavía, → primero hace llegar a los participantes (simulador) y recién después va al sorteo.
   * Solo sin servidor (sitio publicado de demo) o en el notebook (npm run dev): con el CRM real nunca se inventa gente.
   */
  const llegada = !modoLista && pantalla === 'envivo' && !demo && visibles.length === 0 && (local || import.meta.env.DEV)

  /** Paso siguiente del show (lo usan la flecha, → y el control de presentaciones). */
  const r = ronda(sorteo, EVENTO.agua)
  const siguiente: { corto: string; largo: string } | null =
    pantalla === 'inscripcion'
      ? { corto: 'En vivo', largo: 'Siguiente: en vivo' }
      : pantalla === 'envivo'
        ? llegada
          ? { corto: 'Llegan', largo: 'Que lleguen los participantes' }
          : { corto: 'Sorteo', largo: 'Siguiente: el sorteo' }
        : pantalla === 'sorteo'
          ? r === 'terminado'
            ? { corto: 'Destino', largo: 'Ver el destino' }
            : { corto: 'Girar', largo: r === 'ganador' ? 'Girar por el premio' : 'Girar' }
          : pantalla === 'agua'
            ? { corto: 'Sigue', largo: r === 'ganador' ? 'Girar por el premio' : 'Girar el siguiente' }
            : pantalla === 'ganador'
              ? { corto: 'Otra vez', largo: 'Empezar de nuevo' }
              : null
  const avanzar = useCallback(() => {
    sfx.unlockAudio()
    if (pantalla === 'inscripcion') ir('envivo')
    else if (llegada) setDemo(true)
    else if (pantalla === 'envivo') ir('sorteo')
    else if (pantalla === 'sorteo' && ronda(sorteo, EVENTO.agua) === 'terminado') ir('ganador')
    else if (pantalla === 'sorteo' || pantalla === 'agua') accionGirar()
    else if (pantalla === 'ganador') setConfirmar(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pantalla, sorteo, ir, llegada])
  const retroceder = useCallback(() => {
    if (pantalla === 'envivo' && !modoLista) ir('inscripcion')
    else if (pantalla === 'sorteo' || pantalla === 'agua') ir('envivo')
    else if (pantalla === 'ganador') ir('sorteo')
  }, [pantalla, ir])

  const empezarDeNuevo = useCallback(() => {
    if (pendiente.current) clearTimeout(pendiente.current)
    setConfirmar(false)
    setSorteo(emptyDraw())
    setPantalla(INICIO)
  }, [])

  const reiniciar = useCallback(() => {
    if (pendiente.current) clearTimeout(pendiente.current)
    setSorteo(emptyDraw())
    setPantalla('sorteo')
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      sfx.unlockAudio()
      const k = e.key.toLowerCase()
      if (confirmar) {
        e.preventDefault()
        if (k === 'arrowright' || k === 'enter' || k === 'pagedown' || k === 's') empezarDeNuevo()
        else if (k === 'escape' || k === 'arrowleft' || k === 'pageup' || k === 'n') setConfirmar(false)
        return
      }
      if (k === '1') ir(INICIO)
      else if (k === '2') ir('envivo')
      else if (k === '3') ir('sorteo')
      else if (k === '4' && sorteo.winner) ir('ganador')
      else if (k === 'arrowright' || k === 'pagedown') {
        e.preventDefault()
        avanzar()
      } else if (k === 'arrowleft' || k === 'pageup') {
        e.preventDefault()
        retroceder()
      } else if (k === ' ' || k === 'enter') {
        e.preventDefault()
        accionGirar()
      } else if (k === 'v' && sorteo.winner) {
        setPantalla('ganador')
        setRevelar((r) => r + 1)
      } else if (k === 'o') setPanel((p) => !p)
      else if (k === 'd' && !modoLista) setDemo((d) => !d)
      else if (k === 'm') setSonido((s) => !s)
      else if (k === 'f') void document.documentElement.requestFullscreen?.().catch(() => {})
      else if (k === 'escape') setPanel(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ir, accionGirar, avanzar, retroceder, sorteo.winner, confirmar, empezarDeNuevo])

  const fuera = sorteo.out.map(nombreDe)

  return (
    <Stage>
      {pantalla === 'inscripcion' && !modoLista && <Inscripcion participando={visibles.length} />}
      {pantalla === 'envivo' && (modoLista ? <Participantes lista={lista} /> : <EnVivo lista={lista} eventos={eventos} />)}
      {pantalla === 'sorteo' && (
        <Sorteo
          pool={pool}
          nube={calificados.filter((p) => !sorteo.out.includes(p.id)).map((p) => p.nombre)}
          aguaHechos={Math.min(sorteo.out.length, EVENTO.agua)}
          ganador={sorteo.winner ? nombreDe(sorteo.winner) || null : null}
          calificados={calificados.length}
          girar={girar}
          onResultado={onResultado}
        />
      )}
      {pantalla === 'agua' && lista.length > 0 && <AlAgua key={sorteo.out.length} nombre={fuera[fuera.length - 1] ?? ''} fuera={fuera} />}
      {pantalla === 'ganador' && sorteo.winner && nombreDe(sorteo.winner) && <Ganador key={revelar} ganador={nombreDe(sorteo.winner)} suplentes={sorteo.suplentes.map(nombreDe)} sorteados={calificados.length} />}
      {confirmar && <Confirmar onSi={empezarDeNuevo} onNo={() => setConfirmar(false)} />}
      {!panel && !confirmar && <Flechas siempre={demo} siguiente={siguiente} onSiguiente={avanzar} onAnterior={retroceder} puedeVolver={pantalla !== INICIO} />}
      <SelloVentaPlay />
      {panel && (
        <Operador
          pantalla={pantalla}
          ir={ir}
          girar={accionGirar}
          repetir={() => {
            if (!sorteo.winner) return
            setPantalla('ganador')
            setRevelar((r) => r + 1)
          }}
          reiniciar={reiniciar}
          demo={demo}
          toggleDemo={() => setDemo((d) => !d)}
          borrar={() => {
            setDemo(false)
            void borrarTodo()
          }}
          sonido={sonido}
          toggleSonido={() => setSonido((s) => !s)}
          online={online}
          local={local}
          lista={lista}
          ocultar={(id, o) => void ocultar(id, o)}
          cerrar={() => setPanel(false)}
        />
      )}
      {/* Abajo a la izquierda: la esquina derecha es del sello de VentaPlay. */}
      {!online && !panel && (
        <div style={{ position: 'absolute', left: 0, bottom: 0, zIndex: 40, height: 44, display: 'flex', alignItems: 'center', padding: '0 20px 0 18px', background: '#FFFDF4', borderTopRightRadius: 16, fontFamily: 'var(--sans)', fontSize: 15, color: '#E0582E', fontWeight: 800, whiteSpace: 'nowrap' }}>
          ● Sin conexión con el servidor
        </div>
      )}
    </Stage>
  )
}
