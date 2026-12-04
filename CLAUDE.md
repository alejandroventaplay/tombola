# CLAUDE.md — Tómbola (día de campo Auxilia × Reparación Express)

Contexto completo para seguir este proyecto en Claude Code. Leer entero antes de tocar código.

## Qué es

Sorteo en vivo para el **día de campo** del grupo Auxilia (Auxilia Club Asistencia + Reparación Express Automotriz).
La gente escanea un QR → se abre WhatsApp con «Quiero participar» → el bot del CRM pide el nombre y hace 3 preguntas sobre
las marcas → quien responde todo bien entra a la tómbola y aparece al instante en la pantalla grande.
Premio: **2 pasajes ida y vuelta para 2 personas**; el destino es sorpresa (Río de Janeiro) y se revela al final.
Mecánica: los **3 primeros nombres se van «al agua»** (tradición de tómbola), el 4.º gana, y se sortean 2 suplentes en silencio.
Referencia de estructura y tecnología: `~/Claude/tonos-memorice` (mismo stack y convenciones).

## Fuentes de verdad

| Qué | Dónde |
|---|---|
| Diseño UX/UI, animaciones y guion (página «Pantallas») | https://claude.ai/artifact/QA773xnjfzUcXd3748MRME |
| Look & feel, mood de la productora, tómbola anterior | mismo canvas, página «Look & feel» |
| Marca Auxilia | https://claude.ai/artifact/EzBnNQtnR1z4byh1zshXjy |
| Marca Reparación Express | https://claude.ai/artifact/4XNp3YUsTQwy4RG3cp7YkR |

Si el código y el canvas no coinciden, **manda el canvas**. Las animaciones están copiadas del canvas con los mismos tiempos
y curvas (`src/styles/global.css`): no cambiarlas sin pasar por el diseño.

## Stack y comandos

- Vite + React 19 + TypeScript. Sin router ni librerías de UI: estilos inline + `src/styles/global.css`.
- Fuentes self-hosted con `@fontsource` (Anton + Overpass) → funciona sin internet una vez cargado. Sonidos sintetizados con Web Audio (sin archivos).
- Escenario fijo **1920×1080** escalado a la pantalla (TV, proyector o notebook).
- `npm run dev` → http://localhost:5240 · `npm test` · `npm run build`. Lanzador con doble clic: `~/Claude/tombola-campo-local.command`.

## Estructura

```
server/participantes.ts   lógica del endpoint: normaliza celular/nombre/estado, upsert por celular, lista pública sin celulares
server/api-plugin.ts      endpoint local dentro de Vite (dev y preview), guarda en data/participantes.json
src/App.tsx               escenario, pantallas, atajos de teclado, estado del sorteo (localStorage)
src/config.ts             TODO lo ajustable del evento: destino, premio, al agua (3), suplentes (2), pistas, WhatsApp
src/game/draw.ts          sorteo puro: al agua → ganador → suplentes; curva del giro (64 pasos, ~9 s)
src/services/             participantes (lectura cada 1,5 s + cinta de novedades), demo (simulador), sound (Web Audio)
src/screens/              Inscripcion, EnVivo, Sorteo, AlAgua, Ganador
src/components/           ui (Header, QR, Gota, Avión, Ampolletas, Confeti), Operador (panel tecla O)
docs/                     API.md (para el CRM), OPERACION.md (día del evento)
```

## Pantallas y flujo

1 Inscripción (QR que se mece, contador) · 2 En vivo (grilla, el nuevo brilla en naranjo 3 s + «ding», cinta) ·
3 Sorteo (Espacio gira: arranca 1,5 s, a tope 2,5 s con desenfoque, frena 5 s) → tarjeta azul «¡Al agua!» → a los 1,6 s pasa a
4 Al agua (cae a la piscina, salpica, se llena la gota) → Espacio vuelve a girar · al 4.º giro tarjeta naranja + confeti → a los 2,8 s
5 Ganador (el destino se arma letra a letra, timbre «¡Buen viaje!», fanfarria, suplentes en el pase).
Atajos: 1 2 3 4 · Espacio · V (repetir revelación) · O (panel) · D (simular) · M (sonido) · F (pantalla completa).

## VentaPlay

Solo `components/SelloVentaPlay.tsx`: un talón chico fijo en la esquina inferior derecha, igual en todas las pantallas,
sin animación y sin QR. Decisión de Alejandro (30-nov): VentaPlay no es un momento del concurso, es una firma quieta y permanente.

## Endpoint del CRM

`POST /api/participantes` `{ telefono, nombre, estado: respondiendo|calificado|no_califica, pregunta?, total? }`. Detalle en `docs/API.md`.
Los celulares nunca llegan a la pantalla. Token opcional `TOMBOLA_TOKEN` (variable de servidor, nunca `VITE_*`).

## Demo y control del show

Todo avanza con **→** (o la pestaña naranja del borde derecho, o un control de presentaciones; ← vuelve):
EN VIVO → LLEGAN (solo si no hay nadie y es demo: arranca el simulador) → SORTEO → GIRAR → SIGUE (tras cada «al agua») → … → ganador → OTRA VEZ, que abre «¿Empezar de nuevo?»
(→/Enter sí: sorteo a cero y vuelve a la inscripción, con los mismos participantes; ←/Esc no). La pestaña se ve siempre con
la simulación (D); en el evento real solo al mover el mouse. Decisión de Alejandro (30-nov): la demo debe poder hacerse entera con →.
Modo demo sin servidor (1-dic): si `/api/participantes` da 404 (sitio en Vercel antes del sprint 2), la lista vive en el
navegador (localStorage) y el simulador escribe ahí. Un error de red o 5xx sigue mostrando «sin conexión». «Llegan» solo
aparece en ese modo o con `npm run dev`; con el CRM real nunca se inventa gente.

## Decisiones del feedback (30-nov, página de feedback https://claude.ai/artifact/Tym2iJfeGpeVwjtTK2h3eC)

- Título solo «Tómbola» en todas las pantallas; logo de Auxilia más grande (letras del tamaño de Reparación Express).
- Paso 3: «Respondiendo correctamente las 3 preguntas entras a la tómbola».
- Al agua: el nombre cae, salpica, se hunde en el mar y desaparece (3,2 s) con burbujas; la nube del sorteo ya no los muestra.
- Ganador: paisaje de Río (sol, Pan de Azúcar, palmeras, mar) transparente dentro del pase; «¡Gracias a todos por participar!» grande + «¡A disfrutar de la fiesta!».

## Día de campo 4-dic: modo lista + control remoto

- `EVENTO.modo = 'lista'` (`src/config.ts`): 135 participantes fijos de `src/participantesFijos.ts` (Auxilia / Repex), sin QR ni CRM.
  Arranca en «Participantes»; **2 al agua y el 3.º gana** (`agua: 2`). La versión QR + WhatsApp quedó en la rama `qr-whatsapp`.
- Giro manual: **Iniciar** acelera y queda a tope sin límite; **Parar** frena con la curva del diseño y sale el nombre.
  Espacio / → hacen lo mismo (inicia o para según el momento).
- **`/control`** (`src/Control.tsx`): control remoto para el celular. Un botón grande: INICIAR → PARAR → ¡al agua! → INICIAR DE NUEVO
  → … → INICIAR · EL PREMIO → PARAR → ver destino / repetir revelación. Más: ir a pantalla, sonido, reiniciar (doble toque).
- Canal (`src/services/control.ts`): BroadcastChannel (mismo navegador) + `/api/control` en memoria del servidor de Vite
  (otro equipo en la misma wifi: `http://IP-del-notebook:5240/control`). En Vercel no hay `/api/control`: ahí el control
  solo funciona en el mismo navegador. La pantalla es dueña del sorteo; el control manda comandos y muestra el estado.
- **Ganador = tómbola física** (4-dic): en la ronda del premio el control pide elegir el nombre que salió de la tómbola física
  (buscador sin tildes; no aparecen los que se fueron al agua). Sin elección no se puede iniciar. La pantalla gira igual
  y al frenar cae en el elegido (`forzado` en `Sorteo`). Los 2 al agua siguen siendo al azar.

## Reglas de trabajo con Alejandro (dueño)

- Español, conciso y directo. Ejecuta tú los comandos; no le pidas correr cosas.
- Nunca ingresar contraseñas ni claves; el login lo hace él.
- Pedir confirmación antes de acciones reales e irreversibles (envíos de WhatsApp, datos de clientes).
- Commits con autor `Alejandro Yung <alejandro@ventaplay.com>` (Vercel Hobby bloquea otros autores).

## Estado

- **Sprint 1 (hecho):** front completo con las animaciones del diseño, endpoint local + simulador, panel del operador, sonidos, tests,
  sello de VentaPlay, demo con → y feedback 1 aplicado.
- **Sprint 2:** repo en GitHub + Vercel; `/api/participantes` como función de Vercel con almacenamiento compartido
  (Supabase o KV) reutilizando `server/participantes.ts`; conectar el bot del CRM; dominio del evento.
- Pendiente con el cliente: número de WhatsApp del bot (`VITE_WHATSAPP_NUMERO`), preguntas finales, confirmar destino y premio.
- Pendiente: después del evento, extraer lo común con tonos-memorice a un repo de juegos compartido.
