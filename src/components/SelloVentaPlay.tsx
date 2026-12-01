import vpIso from '../assets/marca/ventaplay-iso.svg'
import vpTexto from '../assets/marca/ventaplay-texto.svg'
import { VENTAPLAY } from '../config'

/**
 * Sello permanente de VentaPlay: pegado a la esquina inferior derecha, idéntico en todas las pantallas,
 * quieto (vive fuera de las pantallas, así no se anima al cambiar) y sin QR (el único código en pantalla es el del sorteo).
 * Versión horizontal del talón de Tonos: un talón chico, no un momento del concurso.
 */
export function SelloVentaPlay() {
  return (
    <div
      aria-label="Tómbola hecha por VentaPlay"
      style={{
        position: 'absolute',
        right: 0,
        bottom: 0,
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        height: 44,
        padding: '0 22px 0 20px',
        background: '#FFFDF4',
        borderTopLeftRadius: 16,
        boxShadow: '0 -1px 0 rgba(30,42,54,.08), -1px 0 0 rgba(30,42,54,.08)',
        fontFamily: 'var(--sans)',
        color: '#4A5560',
        fontSize: 15,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <span>Tómbola hecha por</span>
      <span role="img" aria-label="VentaPlay" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <img src={vpIso} alt="" style={{ height: 20, display: 'block' }} />
        <img src={vpTexto} alt="" style={{ height: 14, display: 'block' }} />
      </span>
      <span aria-hidden style={{ width: 1, height: 18, background: '#D9D2BC' }} />
      <span>{VENTAPLAY.whatsapp}</span>
    </div>
  )
}
