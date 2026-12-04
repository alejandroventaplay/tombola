/** Todo lo que se ajusta del evento en un solo lugar. */
export const EVENTO = {
  titulo: 'Tómbola',
  /**
   * 'lista': participantes fijos (src/participantesFijos.ts), sin QR ni CRM — día de campo 4-dic.
   * 'qr': inscripción por QR + WhatsApp + CRM (guardado en la rama qr-whatsapp para otro evento).
   */
  modo: 'lista' as 'lista' | 'qr',
  destino: 'RÍO DE JANEIRO',
  pais: 'Brasil',
  premio: '2 pasajes · ida y vuelta',
  /** Nombres que se van al agua antes del ganador (4-dic: dos al agua, el tercero gana). */
  agua: 2,
  /** Suplentes que se sortean en silencio junto al ganador (por si no está presente). */
  suplentes: 2,
  pistas: ['Pista: tiene playa', 'Pista: 30° de calor', 'Pista: se habla portugués', 'Pista: samba y caipiriña'],
  whatsappNumero: (import.meta.env.VITE_WHATSAPP_NUMERO as string | undefined)?.replace(/\D/g, '') || '',
  whatsappTexto: (import.meta.env.VITE_WHATSAPP_TEXTO as string | undefined) || 'Quiero participar',
} as const

export const waLink = () =>
  EVENTO.whatsappNumero ? `https://wa.me/${EVENTO.whatsappNumero}?text=${encodeURIComponent(EVENTO.whatsappTexto)}` : `https://wa.me/?text=${encodeURIComponent(EVENTO.whatsappTexto)}`

export function numeroVisible(): string {
  const d = EVENTO.whatsappNumero
  if (!d) return '[NÚMERO DE WHATSAPP]'
  if (d.startsWith('569') && d.length === 11) return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`
  return '+' + d
}

/** VentaPlay (quien hizo la tómbola): solo un sello fijo y discreto; nunca compite con el cliente ni con el sorteo. */
export const VENTAPLAY = { whatsapp: '+56 9 5950 7128' } as const
