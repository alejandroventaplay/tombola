/**
 * Endpoint local para el CRM (sprint 1). Vive dentro del servidor de Vite (dev y preview) y guarda en data/participantes.json.
 * En el sprint 2 la misma lógica (server/participantes.ts) pasa a una función /api de Vercel con almacenamiento compartido.
 *
 *   POST   /api/participantes            { telefono, nombre, estado, pregunta?, total? }  (o un arreglo)
 *   GET    /api/participantes            lista pública (sin celulares)
 *   POST   /api/participantes/ocultar    { id, oculto }
 *   DELETE /api/participantes?confirmar=BORRAR
 *
 * Control remoto (/control, p. ej. desde el celular en la misma wifi), en memoria:
 *   POST   /api/control/comandos          { id, accion, pantalla? }   (lo manda el control)
 *   GET    /api/control/comandos?desde=N  comandos nuevos              (lo lee la pantalla)
 *   POST   /api/control/estado            estado de la pantalla
 *   GET    /api/control/estado            último estado               (lo lee el control)
 */
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, Connect } from 'vite'
import { emptyDb, InputError, ocultar, publico, upsert, type Db } from './participantes.ts'

export function apiPlugin(opts: { token?: string; file?: string } = {}): Plugin {
  const file = opts.file ?? path.resolve('data/participantes.json')
  let db: Db = emptyDb()
  try {
    db = { ...emptyDb(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }
  } catch {
    /* primera vez */
  }
  let pending: NodeJS.Timeout | null = null
  const persist = () => {
    if (pending) return
    pending = setTimeout(() => {
      pending = null
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file + '.tmp', JSON.stringify(db))
      fs.renameSync(file + '.tmp', file)
    }, 200)
  }

  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
    res.end(JSON.stringify(body))
  }

  const readBody = (req: IncomingMessage) =>
    new Promise<unknown>((resolve, reject) => {
      let raw = ''
      req.on('data', (c) => {
        raw += c
        if (raw.length > 200_000) reject(new InputError('cuerpo demasiado grande'))
      })
      req.on('end', () => {
        if (!raw) return resolve({})
        try {
          resolve(JSON.parse(raw))
        } catch {
          reject(new InputError('JSON inválido'))
        }
      })
      req.on('error', reject)
    })

  const authorized = (req: IncomingMessage) => !opts.token || req.headers.authorization === `Bearer ${opts.token}`
  /** La pantalla y el panel corren en el mismo origen; el CRM viene de afuera y debe traer el token. */
  const sameOrigin = (req: IncomingMessage) => {
    const o = req.headers.origin ?? req.headers.referer ?? ''
    const host = req.headers.host ?? ''
    return !!o && !!host && o.includes(host)
  }

  let seq = 0
  let comandos: { seq: number; [k: string]: unknown }[] = []
  let estado: unknown = null

  const control: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://local')
    if (!url.pathname.startsWith('/api/control')) return next()
    try {
      if (req.method === 'OPTIONS') return send(res, 204, {})
      if (url.pathname === '/api/control/comandos' && req.method === 'GET') {
        const desde = Number(url.searchParams.get('desde') ?? seq)
        return send(res, 200, { seq, comandos: comandos.filter((c) => c.seq > desde) })
      }
      if (url.pathname === '/api/control/comandos' && req.method === 'POST') {
        if (!authorized(req) && !sameOrigin(req)) return send(res, 401, { ok: false, error: 'token inválido' })
        const b = (await readBody(req)) as Record<string, unknown>
        if (typeof b.id !== 'string' || typeof b.accion !== 'string') throw new InputError('falta id o accion')
        comandos = [...comandos, { ...b, seq: ++seq }].slice(-50)
        return send(res, 200, { ok: true, seq })
      }
      if (url.pathname === '/api/control/estado' && req.method === 'GET') return send(res, 200, { estado })
      if (url.pathname === '/api/control/estado' && req.method === 'POST') {
        if (!authorized(req) && !sameOrigin(req)) return send(res, 401, { ok: false, error: 'token inválido' })
        estado = await readBody(req)
        return send(res, 200, { ok: true })
      }
      return send(res, 405, { ok: false, error: 'método no permitido' })
    } catch (e) {
      if (e instanceof InputError) return send(res, 400, { ok: false, error: e.message })
      console.error('[control]', e)
      return send(res, 500, { ok: false, error: 'error interno' })
    }
  }

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://local')
    if (url.pathname.startsWith('/api/control')) return control(req, res, next)
    if (!url.pathname.startsWith('/api/participantes')) return next()
    try {
      if (req.method === 'OPTIONS') return send(res, 204, {})
      if (url.pathname === '/api/participantes' && req.method === 'GET') {
        return send(res, 200, { participantes: publico(db), ahora: new Date().toISOString() })
      }
      if (url.pathname === '/api/participantes' && req.method === 'POST') {
        if (!authorized(req) && !sameOrigin(req)) return send(res, 401, { ok: false, error: 'token inválido' })
        const body = await readBody(req)
        const items = Array.isArray(body) ? body : [body]
        if (items.length > 500) throw new InputError('máximo 500 por envío')
        const out = items.map((b) => upsert(db, (b ?? {}) as Record<string, unknown>))
        persist()
        return send(res, 200, { ok: true, participantes: out.map((p) => ({ id: p.id, nombre: p.nombre, estado: p.estado })) })
      }
      if (url.pathname === '/api/participantes/ocultar' && req.method === 'POST') {
        if (!authorized(req) && !sameOrigin(req)) return send(res, 401, { ok: false, error: 'token inválido' })
        const b = (await readBody(req)) as { id?: string; oculto?: boolean }
        if (!b.id || !ocultar(db, b.id, b.oculto !== false)) return send(res, 404, { ok: false, error: 'no existe' })
        persist()
        return send(res, 200, { ok: true })
      }
      if (url.pathname === '/api/participantes' && req.method === 'DELETE') {
        if (url.searchParams.get('confirmar') !== 'BORRAR') throw new InputError('agrega ?confirmar=BORRAR')
        if (!authorized(req) && !sameOrigin(req)) return send(res, 401, { ok: false, error: 'token inválido' })
        db = emptyDb()
        persist()
        return send(res, 200, { ok: true })
      }
      return send(res, 405, { ok: false, error: 'método no permitido' })
    } catch (e) {
      if (e instanceof InputError) return send(res, 400, { ok: false, error: e.message })
      console.error('[api]', e)
      return send(res, 500, { ok: false, error: 'error interno' })
    }
  }

  return {
    name: 'tombola-api',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
