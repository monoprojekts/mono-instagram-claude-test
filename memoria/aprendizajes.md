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
- Acelerar el arranque puede romper el juego: en `cups` la bola llegó a verse solo 0,2 s. Hay una prueba automática que exige 0,7 s.
- `breathing`, `tusi`, `steps` y `ebbinghaus` ya se movían desde el primer fotograma: para ellas el arranque rápido no cambia casi nada, así que la tabla «Arranque» excluye las ilusiones.
- En `track`, la respuesta no puede repetirse entre niveles: parece amañado.

## Público
Sin conclusiones todavía: 2 piezas y menos de 24 h. Primeras observaciones (2026-12-31, 16:20 UTC):
- **Hay un primer reparto y luego se frena.** 001 llegó a 148 cuentas en 1 h 25 min y a 160 a las 3 h; después no creció. 002 llegó a 118 en 1 h 40 min y a 120 a las 4 h. Partían de 0 seguidores.
- **Saltos en 3 s:** 56 % (001) y 51 % (002). Es lo primero que hay que atacar: ver E7.
- **% visto:** 44 % (`track`, 31 s) frente a 73 % (`illusion`, 20 s). Puede deberse a la duración y no al formato.
- 0 compartidos y 0 guardados en ambas. A las 16:41 UTC el alcance seguía igual (160 y 120): casi 6 h y 4,5 h después de publicarse.
