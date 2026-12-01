import { useEffect, useState } from 'react'
import { EVENTO, numeroVisible, waLink } from '../config'
import { Avion, Header, QR, display } from '../components/ui'

const paso = (n: number, texto: string) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
    <span style={{ flex: 'none', width: 58, height: 58, borderRadius: '50%', background: '#1E2A36', color: '#C5CF3B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 32 }}>{n}</span>
    <span style={{ fontSize: 34, fontWeight: 600 }}>{texto}</span>
  </div>
)

/** 1 · Inscripción: QR gigante que se mece, contador que late y el pase con el destino en «?». */
export function Inscripcion({ participando }: { participando: number }) {
  const [pista, setPista] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setPista((p) => (p + 1) % EVENTO.pistas.length), 6000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="screen" style={{ background: '#FBF7E8', color: '#1E2A36' }}>
      <Header tono="dia" paso="Inscripción abierta" />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: 'repeating-linear-gradient(90deg, #4E8F3A 0 160px, #5E9F48 160px 320px)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 150, height: 26, background: 'repeating-linear-gradient(90deg, transparent 0 18px, #4E8F3A 18px 22px, transparent 22px 40px)', opacity: 0.5 }} />

      <div style={{ position: 'absolute', left: 96, top: 200, width: 860, display: 'flex', flexDirection: 'column', gap: 34 }}>
        <h1 style={{ margin: 0, ...display, fontSize: 106, lineHeight: 0.95 }}>
          Participa por un
          <br />
          <span style={{ color: '#FF4612' }}>premio sorpresa</span>
        </h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {paso(1, 'Escanea el código con tu celular')}
          {paso(2, `Envía «${EVENTO.whatsappTexto}» por WhatsApp`)}
          {paso(3, 'Respondiendo correctamente las 3 preguntas entras a la tómbola')}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, background: '#1E2A36', color: '#FFFFFF', borderRadius: 22, padding: '20px 28px', width: 'fit-content' }}>
          <span style={{ position: 'relative', width: 16, height: 16 }}>
            <span className="ping" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#C5CF3B' }} />
            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#C5CF3B' }} />
          </span>
          <span key={participando} className="golpe" style={{ fontFamily: 'var(--display)', fontSize: 56, lineHeight: 1 }}>{participando}</span>
          <span style={{ fontSize: 24, color: '#DDE3E8' }}>{participando === 1 ? 'ya está participando' : 'ya están participando'}</span>
        </div>
      </div>

      <div className="sway" style={{ position: 'absolute', right: 120, top: 176, width: 640, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ background: '#FFFFFF', borderRadius: 30, padding: 30, border: '10px solid #FF4612', boxShadow: '0 30px 60px -30px rgba(30, 42, 54, .5)' }}>
          <QR value={waLink()} size={450} />
        </div>
        <div style={{ marginTop: -22, background: '#C5CF3B', color: '#1E2A36', ...display, fontSize: 34, padding: '8px 26px', borderRadius: 14, transform: 'rotate(-3deg)' }}>Escanéame</div>
        <p style={{ margin: '18px 0 0', fontSize: 22, color: '#4A5560' }}>
          o escribe al <b style={{ color: '#1E2A36' }}>{numeroVisible()}</b>
        </p>
      </div>

      <div style={{ position: 'absolute', left: 96, right: 96, bottom: 58, height: 92, display: 'flex', alignItems: 'center', gap: 24, background: '#FFFDF4', borderRadius: 18, padding: '0 28px', boxShadow: '0 10px 30px -14px rgba(0, 0, 0, .35)' }}>
        <Avion size={44} color="#FF4612" className="bob" />
        <span style={{ fontSize: 26, fontWeight: 800 }}>El premio:</span>
        <span style={{ ...display, fontSize: 40 }}>{EVENTO.premio} · destino</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="bob" style={{ width: 40, height: 56, borderRadius: 6, background: '#1E2A36', color: '#FFFFFF', fontFamily: 'var(--display)', fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', animationDelay: `${i * 0.15}s` }}>
              ?
            </span>
          ))}
        </div>
        <span key={pista} className="rise" style={{ marginLeft: 'auto', fontSize: 22, fontWeight: 800, background: '#E1D640', padding: '8px 16px', borderRadius: 30 }}>
          {EVENTO.pistas[pista]}
        </span>
      </div>
    </div>
  )
}
