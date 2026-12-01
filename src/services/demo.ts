import { enviar } from './participantes'

/**
 * Simulador para ensayar sin el CRM: manda participantes al mismo endpoint que usará el CRM,
 * con el mismo ritmo de una fila real (llegan, responden de a una pregunta y califican o no).
 */
const NOMBRES = ['Camila Rojas', 'Matías Fuentes', 'Javiera Soto', 'Pedro Muñoz', 'Diego Herrera', 'Valentina Pérez', 'Tomás Vergara', 'Fernanda Castillo', 'Ignacio Lagos', 'Catalina Díaz', 'Benjamín Silva', 'Antonia Reyes', 'Joaquín Morales', 'Sofía Araya', 'Vicente Torres', 'Isidora Flores', 'Martín Contreras', 'Florencia Navarro', 'Sebastián Rivas', 'Josefa Vega', 'Cristóbal Pino', 'Agustina Bravo', 'Lucas Sepúlveda', 'Emilia Gallardo', 'Felipe Cáceres', 'Trinidad Paredes', 'Nicolás Garrido', 'Amanda Toro', 'Gabriel Fuenzalida', 'Maite Riquelme', 'Francisco Leiva', 'Renata Ortiz', 'Alonso Vidal', 'Julieta Carrasco', 'Maximiliano Sáez', 'Dominga Urrutia', 'Rodrigo Espinoza', 'Paula Cifuentes', 'Andrés Valenzuela', 'Constanza Molina']

interface Sim {
  telefono: string
  nombre: string
  pregunta: number
}

export function startDemo(): () => void {
  let n = 0
  const activos: Sim[] = []
  const id = setInterval(() => {
    if (n < NOMBRES.length && (activos.length < 4 || Math.random() < 0.35)) {
      const s: Sim = { telefono: '5699' + String(1000000 + n * 7919).slice(-7), nombre: NOMBRES[n], pregunta: 1 }
      n++
      activos.push(s)
      void enviar({ telefono: s.telefono, nombre: s.nombre, estado: 'respondiendo', pregunta: 1, total: 3 })
      return
    }
    const s = activos[Math.floor(Math.random() * activos.length)]
    if (!s) return
    if (s.pregunta < 3) {
      s.pregunta++
      void enviar({ telefono: s.telefono, estado: 'respondiendo', pregunta: s.pregunta, total: 3 })
    } else {
      activos.splice(activos.indexOf(s), 1)
      void enviar({ telefono: s.telefono, estado: Math.random() < 0.8 ? 'calificado' : 'no_califica', pregunta: 3, total: 3 })
    }
  }, 1100)
  return () => clearInterval(id)
}
