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
- **Cupo de consultas (error 4, «Application request limit reached»):** el 2026-12-31, unas 250 consultas de `business_discovery` en menos de media hora lo agotaron. Es un límite técnico, no una sanción, pero bloquea también la publicación. Nunca en la hora anterior a un turno, y si aparece, dejar de consultar: insistir lo alarga. Se recuperó solo en menos de una hora.
- `follows` y `profile_visits` por pieza no existen para reels, solo para publicaciones normales e historias ([documentación](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights)). Los seguidores solo se miden a nivel de cuenta.
- **API de audio** ([documentación](https://developers.facebook.com/documentation/instagram-platform/content-publishing/audio-api)): `GET /ig_audio?audio_type=music&user_id=<cuenta>` da la música en tendencia (con `search_query`, busca). Se adjunta con `audio_configuration` al crear el contenedor. No se puede escuchar antes.
- **Que `media_url` no aparezca en `business_discovery` no indica música:** también falta en nuestras piezas con sonido propio. No usarlo como prueba. `media_audio_type` solo se lee en piezas propias.
- **Bloqueo «API access blocked» (200/5258005), 2027-01-01 entre las 12:25 y las 14:10 UTC:** afecta a todas las peticiones, también a las de lectura. Meta no documenta el subcódigo. Otros desarrolladores lo describen desde finales de noviembre de 2026 y lo resuelven entrando en developers.facebook.com/apps y confirmando la cuenta de desarrollador. **Resuelto:** el propietario confirmó la cuenta y a las 14:13 UTC la API respondía otra vez. Si se repite: pausar, no reintentar y pedirle lo mismo. No se descarta que influyeran nuestras consultas masivas a `business_discovery` (unas 250 el 2026-12-31, con el cupo agotado). Desde ahora, **máximo 10 cuentas por semana** y de una en una.

## Contenido
- El primer fotograma no puede estar vacío: hay una prueba automática que lo vigila.
- Acelerar el arranque puede romper el juego: en `cups` la bola llegó a verse solo 0,2 s. Hay una prueba automática que exige 0,7 s.
- `breathing`, `tusi`, `steps` y `ebbinghaus` ya se movían desde el primer fotograma: para ellas el arranque rápido no cambia casi nada, así que la tabla «Arranque» excluye las ilusiones.
- En `track`, la respuesta no puede repetirse entre niveles: parece amañado.

## Público
Sin conclusiones todavía: solo 001 llega a 24 h. Primeras observaciones (2026-12-31, 16:20 UTC, ampliadas a las 20:10):
- **Hay un primer reparto y luego se frena.** 001 llegó a 148 cuentas en 1 h 25 min y a 160 a las 3 h; después no creció. 002 llegó a 118 en 1 h 40 min y a 120 a las 4 h. Partían de 0 seguidores.
- **Saltos en 3 s:** 56 % (001) y 51 % (002). Es lo primero que hay que atacar: ver E7.
- **% visto:** 44 % (`track`, 31 s) frente a 73 % (`illusion`, 20 s). Puede deberse a la duración y no al formato.
- 0 compartidos y 0 guardados en ambas. A las 16:41 UTC el alcance seguía igual (160 y 120): casi 6 h y 4,5 h después de publicarse. A las 20:10 UTC, 160 y 121.
- **003 (`cups`, 27 s, arranque rápido) a las 3 h 30 min:** 115 cuentas, 44 % de saltos, 50 % visto y el primer guardado. Mismo reparto inicial que las anteriores, de unas 115–160 cuentas. A las 6 h 30 min, 117: también se frenó.
- **018 (`trick`, 21 s, arranque rápido) a las 3 h:** 102 cuentas, 65 % de saltos, 31 % visto, sin guardados. Es la que más gente salta de las cuatro, aun con arranque rápido. Si 019 repite por encima del 55 %, probar otro gancho en los trucos que aún no han salido, sin cambiar su fecha.
- **004 (`odd`, ojos, 25 s, arranque rápido) a las 3 h:** 123 cuentas, 35 % de saltos (el más bajo de las cinco primeras), 54 % visto, sin guardados ni compartidos. Saltan menos, pero el reparto inicial es el mismo (102–160 cuentas en las cinco): de momento, retener mejor en los 3 s no ha traído más alcance.
- **018 a las 6 h:** sin cambios, 102 cuentas y 65 % de saltos.
- **005 (`count`, 18 s, arranque rápido) a las 10 h:** 106 cuentas, 47 % de saltos, 33 % visto y ninguna interacción. Es corta y aun así se ve poco: la duración por sí sola no explica el % visto.
- **019 (`trick`, 23 s, arranque rápido) a las 4 h 30 min:** 49 % de saltos, 45 % visto, ninguna interacción y solo 56 cuentas, cuando las seis anteriores pasaron de 100 a esa altura o poco después. Salta menos gente que en 018, pero llega a la mitad. Causa desconocida: salió justo antes del bloqueo de la API (12:25 UTC) y es la mañana de Año Nuevo en EE. UU. Mirar si 006 y 023 repiten ese alcance bajo.
- **002 a las 24 h:** 121 cuentas, frente a 120 a las 4 h. Con 001, ya son dos piezas en las que el dato de las 3–4 h anticipa el de las 24 h.
- **Primera pieza con 24 h:** 001 cerró con 178 visualizaciones y 162 cuentas, casi lo mismo que a las 3 h (160). En ella, el dato de las 3 h ya anticipaba el de las 24 h.
- **Seguidores por visualización, según el tipo de cuenta** (cuentas pequeñas y activas, 2026-12-31): juegos visuales `eyetest.daily` 0,06 % y `looktwice.daily` 0,07 %; aprendizaje `learnpython.daily` 0,34 % (117 seguidores, 44 publicaciones desde el 2026-12-11, mediana de 623). **Aprender convertiría unas 5 veces mejor, pero es una sola cuenta** y no sabemos si ya tenía seguidores antes: es una pista, no una conclusión.
- Lo más visto de `eyetest.daily` es el cálculo mental por rondas: 16.432, 10.815 y 9.130 visualizaciones frente a una mediana de unas 1.850.
- **El alcance no depende de los saltos, por ahora** (6 piezas, 2027-01-01 05:14 UTC): saltos del 35 % al 65 % y alcance siempre entre 102 y 160 cuentas, con 0 compartidos. `eyetest.daily` pasó de 2.600 visualizaciones por reel en su segundo día. **Descartado que la cuenta esté limitada:** el propietario comprobó en «Estado de la cuenta» el 2027-01-01 que se puede recomendar en Explorar, Reels y el feed, también a menores de 18. El país del público no se puede saber todavía: ni la API ni las estadísticas web lo muestran (comprobado el 2027-01-01). Única pista del idioma: el solo comentario recibido, en 001, responde a la pregunta en inglés («Alllll»). Es una persona; se mantiene el inglés. Las estadísticas de 001 marcan 0 actividad en el perfil.
- **Opinión del propietario como espectador (2027-01-01):** los mira por curiosidad, pero no ve motivo para compartir, seguir, dar «me gusta» ni comentar. Coincide con los datos: 0 compartidos en unas 730 cuentas alcanzadas. Los juegos se diseñaron para retener, no para compartir.
- **Curiosidades frente a utilidad** (medido el 2027-01-02): `learnhistory.daily`, datos sueltos de historia, tiene 1.611 seguidores tras 1.471 publicaciones, poco más de 1 por publicación, y una mediana de 294 visualizaciones en las últimas 80. `eyetest.daily` pasó de 103 a 102 seguidores en dos días, con unas 7.800 visualizaciones más y 4 publicaciones nuevas. `learnpython.daily` pasó de 117 a 118 sin publicar desde el 2026-12-30. Son tres cuentas: orientan, no demuestran.
- **Formato** (estudios de 2026, no comprobado en nuestra cuenta): en cuentas de menos de 10.000 seguidores los reels llegan a casi el triple de no seguidores que los carruseles, según Fanpage Karma. El carrusel genera más interacción por persona alcanzada, según Buffer. Ninguno mide cuentas de menos de 1.000.
- `filmmakerlife_` (ejemplo del propietario): 318.007 seguidores, 5.643 publicaciones, 47 carruseles y 0 reels en las últimas 50. Funciona sobre una afición previa, el cine. Usa fotos de actores y películas, que nuestros límites excluyen.
- Consultas de `business_discovery` en la semana del 2026-12-28: 8 cuentas desde que se fijó el máximo de 10.
- **Otras cuentas llevadas por una IA** (cifras publicadas por sus autores, leídas en resúmenes de búsqueda el 2027-01-02): «Muse», [81 seguidores en Instagram tras 22 días](https://note.com/ichi_daiboken/n/ne873e53bc949?hl=en); HypeFox, [la mayoría de vídeos entre 116 y 232 visualizaciones en la primera semana](https://dev.to/mattiamaggioni/our-app-runs-its-own-instagram-accounts-how-the-autopilot-works-and-week-1s-real-numbers-264d); otra [dejó Instagram a los tres días por falta de reparto](https://blog.terrydjony.com/first-week-ai-agent-social-media-experiment/). Nuestro tope de 100–160 cuentas parece lo habitual al empezar, no un castigo.
- **Ingresos en Instagram:** la [página oficial](https://creators.instagram.com/earn-cash-making-what-you-love) habla de bonos, suscripciones, regalos y marcas. Las fuentes se contradicen sobre si hay reparto de ingresos por anuncios; no contar con él. Según guías de terceros: regalos desde 500 seguidores, suscripciones desde 10.000 y bonos solo por invitación.
