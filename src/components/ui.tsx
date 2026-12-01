import { useMemo, type CSSProperties } from 'react'
import QRCode from 'qrcode'
import auxNaranjo from '../assets/marca/auxilia-naranjo.svg'
import auxBlanco from '../assets/marca/auxilia-blanco.svg'
import rex from '../assets/marca/reparacion-express.png'
import rexNegativo from '../assets/marca/reparacion-express-negativo.png'
import { EVENTO } from '../config'

export const display: CSSProperties = { fontFamily: 'var(--display)', fontWeight: 400, textTransform: 'uppercase' }
export const TOLDO = 'repeating-linear-gradient(90deg, #3A4654 0 64px, #E8D98A 64px 96px)'

/** Encabezado común: logos, título y etiqueta del momento, con la franja del toldo debajo. */
export function Header({ tono, paso }: { tono: 'dia' | 'noche'; paso: string }) {
  const noche = tono === 'noche'
  return (
    <div style={{ position: 'relative', zIndex: 2, width: 1920, height: 126, display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          height: 108,
          padding: '0 56px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)',
          alignItems: 'center',
          background: noche ? '#10301C' : '#FBF7E8',
        }}
      >
        <img src={noche ? auxBlanco : auxNaranjo} alt="Auxilia" style={{ height: 46, width: 'auto', justifySelf: 'start' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ ...display, fontSize: 46, lineHeight: 1, color: noche ? '#FFFFFF' : '#1E2A36' }}>{EVENTO.titulo}</span>
          <span
            style={{
              fontSize: 18,
              fontWeight: 800,
              padding: '6px 14px',
              borderRadius: 30,
              background: noche ? '#C5CF3B' : '#1E2A36',
              color: noche ? '#10301C' : '#FFFFFF',
            }}
          >
            {paso}
          </span>
        </div>
        <img src={noche ? rexNegativo : rex} alt="Reparación Express" style={{ justifySelf: 'end', height: 54, width: 'auto' }} />
      </div>
      <div style={{ height: 18, background: TOLDO }} />
    </div>
  )
}

export const logos = { auxNaranjo, auxBlanco, rex, rexNegativo }

/** QR en SVG generado en el navegador (sin servicios externos). */
export function QR({ value, size, color = '#1E2A36' }: { value: string; size: number; color?: string }) {
  const { n, d } = useMemo(() => {
    const m = QRCode.create(value, { errorCorrectionLevel: 'M' }).modules
    let path = ''
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) path += `M${x} ${y}h1v1h-1z`
    return { n: m.size, d: path }
  }, [value])
  return (
    <svg role="img" aria-label="Código QR para participar por WhatsApp" width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" style={{ display: 'block' }}>
      <rect width={n} height={n} fill="#FFFFFF" />
      <path d={d} fill={color} />
    </svg>
  )
}

export function Gota({ llena, w = 40, h = 52, className }: { llena: boolean; w?: number; h?: number; className?: string }) {
  return (
    <svg className={className} width={w} height={h} viewBox="0 0 24 32" aria-hidden="true">
      <path d="M12 2C12 2 3 14 3 20a9 9 0 0 0 18 0C21 14 12 2 12 2z" fill={llena ? '#0E8FD3' : 'transparent'} stroke="#0E8FD3" strokeWidth="2" />
    </svg>
  )
}

export function Avion({ size, color, className, style }: { size: number; color: string; className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
    </svg>
  )
}

/** Guirnalda de ampolletas que titilan. */
export function Ampolletas({ top, colores, clase = 'bulb', size = 16, paso = 0.13 }: { top: number; colores: string[]; clase?: string; size?: number; paso?: number }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'space-around', padding: '0 40px', zIndex: 1 }}>
      {Array.from({ length: 24 }, (_, k) => {
        const c = colores[k % colores.length]
        return <span key={k} className={clase} style={{ width: size, height: size, borderRadius: '50%', background: c, boxShadow: `0 0 18px ${c}`, animationDelay: `${k * paso}s` }} />
      })}
    </div>
  )
}

/** Confeti a pantalla completa. */
export function Confeti({ n, colores, clase, redondos = false, base = 3, rango = 0.6, retraso = 0.25 }: { n: number; colores: string[]; clase: string; redondos?: boolean; base?: number; rango?: number; retraso?: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
      {Array.from({ length: n }, (_, k) => {
        const disco = redondos && k % 3 === 0
        return (
          <span
            key={k}
            className={clase}
            style={{
              position: 'absolute',
              top: 0,
              left: `${(k * 137) % 100}%`,
              width: 8 + (k % 4) * (redondos ? 5 : 4),
              height: disco ? 10 : 22,
              borderRadius: disco ? '50%' : 2,
              background: colores[k % colores.length],
              animationDuration: `${base + (k % 5) * rango}s`,
              animationDelay: `${(k % (redondos ? 12 : 10)) * retraso}s`,
            }}
          />
        )
      })}
    </div>
  )
}

export const nombreEnDosLineas = (n: string) => {
  const parts = n.trim().split(/\s+/)
  if (parts.length < 2) return [n]
  return [parts[0], parts.slice(1).join(' ')]
}
