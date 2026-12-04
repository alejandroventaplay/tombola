import { useEffect } from 'react'
import { EVENTO } from '../config'
import { Gota, Header } from '../components/ui'
import * as sfx from '../services/sound'

const ola = (amp: number, y: number) => {
  let d = `M0 ${y}`
  for (let x = 0; x < 2400; x += 120) d += ` Q ${x + 60} ${y - amp} ${x + 120} ${y}`
  return d
}

/** 4 · Al agua: la tarjeta cae a la piscina, salpica, hace ondas y se llena una gota. */
export function AlAgua({ nombre, fuera }: { nombre: string; fuera: string[] }) {
  const n = fuera.length
  useEffect(() => {
    const t = setTimeout(() => sfx.splash(), 720)
    return () => clearTimeout(t)
  }, [])
  const gotas = Array.from({ length: 18 }, (_, k) => {
    const ang = Math.PI * (0.1 + (0.8 * k) / 17)
    const r = 180 + (k % 4) * 70
    return { s: 10 + (k % 3) * 8, dx: Math.round(-Math.cos(ang) * r * 1.8), dy: Math.round(-Math.sin(ang) * r), dl: (k % 6) * 0.12 }
  })
  const texto = n < EVENTO.agua ? `${n} de ${EVENTO.agua} · ${EVENTO.agua - n === 1 ? 'queda 1' : `quedan ${EVENTO.agua - n}`} antes del ganador` : `${n} de ${EVENTO.agua} · ¡el próximo nombre gana!`

  return (
    <div className="screen" style={{ background: 'radial-gradient(ellipse at 50% 30%, #1C4A2E 0%, #10301C 65%)', color: '#FFFFFF' }}>
      <Header tono="noche" paso="Sorteo · al agua" />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 176, textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--display)', fontSize: 170, lineHeight: 0.9, textTransform: 'uppercase', color: '#5CC3F5' }}>¡Al agua!</div>
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
          {Array.from({ length: EVENTO.agua }, (_, k) => (
            <Gota key={k} llena={k < n} w={46} h={60} className={k === n - 1 ? 'fill' : undefined} />
          ))}
          <span style={{ fontSize: 30, fontWeight: 800, marginLeft: 10 }}>{texto}</span>
        </div>
      </div>

      <div className="dive" style={{ position: 'absolute', left: '50%', top: 560, width: 1100, height: 230, borderRadius: 30, background: '#FFFDF4', boxShadow: '0 0 0 7px #FFFFFF, 0 30px 60px -20px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        <span style={{ fontFamily: 'var(--display)', fontSize: Math.min(130, Math.floor(1000 / (Math.max(1, nombre.length) * 0.48))), lineHeight: 1, textTransform: 'uppercase', color: '#1E2A36', whiteSpace: 'nowrap' }}>{nombre}</span>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 300, background: 'linear-gradient(180deg, #1AA3E8 0%, #0E8FD3 30%, #0A5F96 100%)', zIndex: 2 }}>
        <svg className="wave" style={{ position: 'absolute', left: 0, top: -36 }} width="2400" height="60" viewBox="0 0 2400 60" aria-hidden="true">
          <path d={ola(30, 30) + ' V 60 H 0 Z'} fill="#1AA3E8" />
        </svg>
        <svg className="wave2" style={{ position: 'absolute', left: -240, top: 40, opacity: 0.35 }} width="2400" height="40" viewBox="0 0 2400 40" aria-hidden="true">
          <path d={ola(20, 20)} fill="none" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
        {Array.from({ length: 14 }, (_, k) => (
          <span key={'b' + k} className="burbuja" style={{ position: 'absolute', left: `calc(50% + ${((k * 97) % 600) - 300}px)`, top: 230 + (k % 4) * 15, width: 10 + (k % 3) * 8, height: 10 + (k % 3) * 8, borderRadius: '50%', border: '3px solid rgba(255,255,255,.75)', animationDelay: `${1.3 + (k % 7) * 0.3}s` }} />
        ))}
        <span className="ripple" style={{ position: 'absolute', left: '50%', top: 20, width: 700, height: 90, borderRadius: '50%', border: '4px solid rgba(255,255,255,.7)' }} />
        <span className="ripple" style={{ position: 'absolute', left: '50%', top: 20, width: 700, height: 90, borderRadius: '50%', border: '4px solid rgba(255,255,255,.5)', animationDelay: '1s' }} />
      </div>
      <div style={{ position: 'absolute', left: '50%', top: 790, zIndex: 3 }}>
        {gotas.map((d, k) => (
          <span key={k} className="gota" style={{ position: 'absolute', width: d.s, height: d.s, borderRadius: '50%', background: '#BFE8FF', ['--dx' as string]: `${d.dx}px`, ['--dy' as string]: `${d.dy}px`, animationDelay: `${d.dl}s` }} />
        ))}
      </div>

      <div style={{ position: 'absolute', left: 56, top: 176, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: '#9FC9E4' }}>Ya se fueron al agua</span>
        {fuera.map((f, i) => (
          <span key={f + i} style={{ fontSize: 24, fontWeight: 800, padding: '8px 16px', borderRadius: 30, background: i === n - 1 ? '#0E8FD3' : 'rgba(14,143,211,.25)', border: i === n - 1 ? '0' : '2px solid #0E8FD3' }}>
            {i + 1} · {f}
          </span>
        ))}
      </div>
    </div>
  )
}
