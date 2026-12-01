# Endpoint para el CRM

El bot de WhatsApp (CRM) avisa a la pantalla cada vez que un participante cambia de estado.
Se puede mandar el mismo celular muchas veces: se actualiza (upsert por celular), nunca se duplica.

## Enviar un participante

`POST /api/participantes`

```json
{ "telefono": "+56 9 8123 4567", "nombre": "Camila Rojas", "estado": "respondiendo", "pregunta": 2, "total": 3 }
```

| Campo | Obligatorio | Valores |
|---|---|---|
| `telefono` (o `phone`, `celular`) | sí | 8 a 15 dígitos, con o sin +56 / espacios. Se guarda pero **nunca se muestra** |
| `nombre` (o `name`) | la primera vez | Se limpia y capitaliza («camila ROJAS» → «Camila Rojas»), máx. 40 caracteres |
| `estado` (o `status`) | la primera vez | `respondiendo`, `calificado` (entra a la tómbola), `no_califica` |
| `pregunta`, `total` | no | Para mostrar «Camila · 2/3» mientras responde |

También acepta un arreglo de hasta 500 participantes en un solo envío.

Respuesta: `200 { "ok": true, "participantes": [{ "id", "nombre", "estado" }] }` · `400 { "ok": false, "error": "…" }` si falta algo.

### Flujo sugerido en el bot

1. Recibe «Quiero participar» → pide el nombre → `estado: respondiendo, pregunta: 1`.
2. Cada respuesta → `estado: respondiendo, pregunta: N`.
3. Termina con todo bien → `estado: calificado` (aparece al instante en la pantalla, en naranjo y con sonido).
4. Termina mal → `estado: no_califica` (aparece tachado; no entra al sorteo).

## Seguridad

Si el servidor tiene `TOMBOLA_TOKEN`, el CRM debe mandar `Authorization: Bearer <token>`.
La pantalla y el panel del operador (mismo origen) no lo necesitan.

## Otros

- `GET /api/participantes` → lista pública (id, nombre, estado; **sin celulares**).
- `POST /api/participantes/ocultar` `{ "id": "…", "oculto": true }` → saca un nombre de la pantalla y del sorteo.
- `DELETE /api/participantes?confirmar=BORRAR` → borra todo (para ensayos).

## Probar desde la terminal

```bash
curl -X POST http://localhost:5240/api/participantes \
  -H 'Content-Type: application/json' \
  -d '{"telefono":"981234567","nombre":"Camila Rojas","estado":"calificado"}'
```

## Local vs. evento

En el sprint 1 el endpoint vive en el servidor local (`npm run dev`) y guarda en `data/participantes.json`.
El CRM está en internet y no llega a `localhost`: para un ensayo con el CRM real se puede exponer el puerto con
`cloudflared tunnel --url http://localhost:5240`. En el sprint 2 pasa a una función de Vercel con almacenamiento compartido
(misma lógica: `server/participantes.ts`).
