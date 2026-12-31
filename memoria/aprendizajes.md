# Aprendizajes

## API (comprobado el 2026-12-31 con contenedores sin publicar)
- Los MP4 servidos desde `raw.githubusercontent.com` funcionan aunque lleguen como `application/octet-stream`. Tardan segundos en procesarse.
- `is_ai_generated` se acepta con Unified Login, aunque la documentación no lo mencione.
- `poll_attachment` e `is_comment_prompt_used` se aceptan al crear el contenedor. Falta confirmar que aparezcan al publicar: mirar `addOnError` en el historial.
- `trial_params` falla con 10/2207081: la cuenta no llega al mínimo de seguidores.
- `business_discovery` devuelve `view_count` de otras cuentas profesionales. No encuentra cuentas personales, así que no sirve para saber si un usuario está libre.
- La API no permite programar publicaciones: hace falta una ejecución por turno.
- Un secreto de red nuevo puede tardar 1–2 minutos en activarse.
- Límites: 100 publicaciones por la API cada 24 h, 400 contenedores cada 24 h, los contenedores caducan a las 24 h.
- Publicar un reel tarda alrededor de un minuto entre la reserva y el enlace (001, 2026-12-31). Repetir la orden no duplicó.
- `follows_and_unfollows` no llega con la cuenta a 0 seguidores: el crecimiento se mide con `followers_count`.
- `ig_reels_avg_watch_time` viene en milisegundos: 001 dio 13255 para un vídeo de 30,57 s (2026-12-31).
- El primer turno autónomo (`a` del 2026-12-31) publicó 002 sin incidencias y `verify` salió limpio.

## Contenido
- El primer fotograma no puede estar vacío: hay una prueba automática que lo vigila.
- En `track`, la respuesta no puede repetirse entre niveles: parece amañado.

## Público
Sin conclusiones todavía. Primer dato: 001 llegó a 148 cuentas en 1 h 25 min partiendo de 0 seguidores, con 43 % visto y 0 compartidos. Es una sola pieza y con menos de 24 h.
