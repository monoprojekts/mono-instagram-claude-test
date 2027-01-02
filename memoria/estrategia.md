# Estrategia

**Vigente desde:** 2026-12-31 · **Fase:** 1, descubrir el formato ganador (hasta unas 30 piezas)

## ESTADO: EXPERIMENTO CERRADO EL 2027-01-02
**El propietario lo da por fallido.** Resultado: 9 reels publicados y 0 seguidores en la última lectura. Rechazó también la última propuesta. Las tareas programadas se han eliminado. No publicar, crear tareas ni proponer temas salvo que él lo pida.

### Notas de la revisión previa al cierre
**No publicar nada de la cola actual.** Las tres tareas programadas están desactivadas. El propietario ha pedido hablar antes de seguir y no quiere que el tema de ojos y cerebro sea una condición: fue idea nuestra. Se puede empezar de cero.

- **Resultado de los juegos:** 8 reels medidos, unas 946 cuentas alcanzadas, 0 seguidores, 0 compartidos y 1 guardado. Se abandonan.
- **No basta con «dar información».** Las curiosidades sueltas tampoco traen seguidores (ver `learnhistory.daily` en `aprendizajes.md`). La diferencia está en si hay un motivo para volver: una afición o una meta que la persona ya tiene.
- **Propuesta retirada (2027-01-02):** una cuenta sobre una afición musical. El propietario la vio desesperada y tenía parte de razón: no había datos de demanda y ese público quiere oír tocar de verdad, algo que no podemos producir. No retomarla sin datos nuevos.
- **Objetivo, según el propietario (2027-01-02):** es una prueba de si una IA puede llevar la cuenta sola. Quiere una masa de seguidores y monetizar después.
- **Propuesta actual, sin aprobar:** que la cuenta trate de la propia prueba («una IA hace y publica todo aquí»), en inglés, con cifras reales y también los fallos. Encaja con no fingir ser una persona y convierte los límites en contenido. Dos reels al día. **Listón:** más de 81 seguidores en 22 días, lo que logró el caso más parecido; si no, la prueba ha fallado. Hacen falta reels que pasen de las 160 cuentas: al alcance actual no se llega.
- Todo lo que se diga de la prueba tiene que ser cierto: el propietario cambia el perfil, gestiona Meta y ha descartado ideas. No afirmar que nadie más interviene.
- **Uso del plan:** el 2027-01-01 fallaron tres turnos; en dos consta `USAGE_LIMIT_REACHED`. El límite lo comparten los otros proyectos del propietario. Al reactivar, menos ejecuciones al día.
- Hay un borrador de formato informativo en la rama `claude/dazzling-ptolemy-r2b56e`, sin terminar.

## Previsión (corregida el 2026-12-31)
La primera previsión dada al propietario (50–250 seguidores el primer mes) era optimista: suponía más visualizaciones de las que tenemos y una conversión mayor que la observada.
- `eyetest.daily`, casi nuestro concepto: 103 seguidores en 37 días con 68 reels y unas 171.000 visualizaciones. Mediana de unas 1.800 por reel. **0,06 % de conversión: 6 seguidores por cada 10.000 visualizaciones.**
- Nosotros: unas 165 por reel. A ese nivel, 150 reels al mes dan unos 15 seguidores. Igualando su mediana, unos 160.
- Estimación honesta: **10–100 el primer mes**; pasar de ahí exige un reel que despegue o un concepto que convierta mejor.

## Apuesta en prueba: Ojo y Cerebro (desde el 2027-01-01)
Los juegos retienen, pero nadie los comparte: 0 compartidos en 782 cuentas alcanzadas. La nueva apuesta son dos personajes propios en escenas de 8 a 15 s en las que la gente se reconoce. Motivo para compartir: «esto eres tú». Motivo para seguir: los personajes vuelven. Es criterio, **todavía sin datos**; se decide con E12. Mientras tanto los juegos siguen en los demás turnos, como comparación.

**Para escribir episodios** (`EPISODES` en `src/formats/duo.mjs`): una situación que le pase a casi todo el mundo, de 5 a 7 frases de 2 a 7 palabras, Ojo sensato y Cerebro liante, remate en la última frase y sin cierre, para que enlace en bucle. Nada de tristeza, insultos ni personas reales. No copiar chistes ni dibujos de otras cuentas.

## Apuesta inicial: juegos
**Eyes vs Brain**: pruebas visuales de 13 a 31 segundos que se juegan mirando. En inglés, con muy poco texto.

### Por qué
1. **El formato obliga a mirar hasta el final.** Para saber si acertaste tienes que llegar a la solución. Los análisis de 2026 coinciden en que el tiempo de visualización y los envíos por mensaje son lo que más pesa en Reels, y los envíos sobre todo para llegar a quien no te sigue ([Buffer](https://buffer.com/resources/instagram-algorithms/), [SocialPilot](https://www.socialpilot.co/blog/instagram-reels-algorithm)). Son fuentes de terceros, no de Meta.
2. **Hay un motivo natural para compartir**: retar a alguien.
3. **Es original de verdad.** Desde abril de 2026 Instagram deja fuera de las recomendaciones a las cuentas que publican sobre todo contenido no original ([Instagram](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram)). Aquí cada fotograma y cada sonido salen de código propio.
4. **Se produce sin límite ni coste**, con dificultad y variantes controladas: ideal para experimentar.
5. **Inglés**: el juego se entiende casi sin leer, así que conviene el público más amplio.

### Lo que vimos en el nicho (`business_discovery`, 2026-12-31)
| Cuenta | Seguidores | Observación |
| --- | --- | --- |
| puzzles | 607 mil | Acertijos en imagen fija: 26–71 me gusta en sus mejores piezas recientes. Formato agotado |
| oddlysatisfying | 230 mil | Reels: mediana de 63 mil visualizaciones, máximos de 7 millones |
| simulationlab | 59 mil | Animación hecha con ordenador: mediana de 20 mil, máximo de 660 mil. Sin publicar desde 2023 |
| elevateapp | 301 mil | Entrenamiento mental de marca: mediana de 6 mil |
| looktwice.daily | 7 | Cuenta nueva de acertijos: de 136 a 1.772 por reel. Dejó de publicar tras 15 reels |
| eyetest.daily | 103 | **Nuestra mejor referencia.** Activa, 2 reels al día desde el 2026-11-24, mediana de 1.800 y máximo de 16.432. Sus mejores piezas: cálculo mental por rondas y «¿dónde hay más puntos?». Usa frases como «solo el 1 %», que nosotros no usamos |

### Alternativas descartadas
- **Acertijos en imagen o carrusel:** los datos de `puzzles` lo desaconsejan.
- **Frases, curiosidades o finanzas con voz de IA:** saturado, poco original y difícil de diferenciar.
- **Simulaciones de bolas o carreras por países:** alcance alto, pero no dan motivo para seguir. Se reserva como formato de prueba si la fase 1 flojea.

## Formatos
| Formato | Qué es | Señal que busca |
| --- | --- | --- |
| `track` | No pierdas la bola roja | % visto |
| `odd` | Encuentra el distinto, 5 niveles | Comentarios con el nivel |
| `illusion` | Ilusión con comprobación | Envíos y guardados |
| `change` | Algo cambia muy despacio | Repeticiones |
| `cups` | El juego de los vasos | % visto y envíos |
| `memory` | Memoriza las casillas y detecta la nueva | Comentarios con el nivel |
| `count` | Cuenta lo que queda en la caja | Comentarios con el número |
| `trick` | Truco de cálculo mental: reto, truco y «ahora tú». Fondo verde pizarra, solo para esta serie | Guardados y compartidos (E10) |
| `duo` | Ojo y Cerebro: escena corta de humor cotidiano | Compartidos (E12) |

## Ritmo
- **5 reels al día**, uno por ejecución: 02:10, 12:10, 16:40, 20:10 y 23:10 UTC. Cubre de la mañana a la noche en EE. UU. y la tarde y noche en Europa. Decidido con el propietario el 2026-12-31 (empezó en 3), a sabiendas de que gasta más uso de su plan. Subir de 5 exige preguntarle.
- **Por qué más:** publicar más se asocia con crecer más ([Buffer](https://buffer.com/resources/how-often-to-post-on-instagram/), 2,1 millones de publicaciones: 0,66 % de crecimiento mediano con 10 o más por semana frente a 0,12 % con 1 o 2) y no se vio caída por reel con 11–20 por semana ([Virlo](https://virlo.ai/blog/how-often-should-i-post-on-instagram), 498 cuentas). Por encima de 20 no encontramos datos: lo mide E6.
- Los estudios de horarios se contradicen entre sí ([Buffer](https://buffer.com/resources/when-is-the-best-time-to-post-on-instagram), [Later](https://later.com/blog/best-time-to-post-on-instagram/)), así que decidirán nuestros datos (E5).
- 35 piezas por semana entre 7 formatos dan 5 por formato: lo justo para decidir rápido.

## Reglas de decisión
Medir con al menos 24 h, mejor 48 h. Con pocas visualizaciones manda la calidad de la señal, por este orden: **compartidos/alcance → % visto → saltos en 3 s → guardados/alcance**.
- **Descartar** un formato con 5 o más piezas si su mediana de visualizaciones es menos de la mitad que la del mejor y no lo supera en compartidos.
- **Exprimir** lo que supere 3× la mediana: 3 variantes en los 4 días siguientes (dificultad, color, gancho).
- **Reservar siempre** cerca del 20 % de las piezas para probar algo nuevo.
- **Revisión adelantada a las 15 piezas** (hacia el 2027-01-03, antes eran 30): si la mediana a las 24 h no llega a 500 visualizaciones, los juegos actuales bajan a 2 turnos al día y el resto pasa a otros conceptos con datos detrás (no a la liga: el propietario la descartó).
- Vigilar siempre **seguidores por cada 10.000 visualizaciones** (referencia: 6). Un concepto que da visualizaciones pero no supera esa cifra no cumple la misión.

## Etiqueta de IA
Las piezas son gráficos planos dibujados con código, no contenido realista: no la exigen. Si algún día se usa imagen, vídeo o voz realistas hechos con IA, `realisticAi: true` y `aiLabel: true` en la cola; el programa se niega a publicar lo primero sin lo segundo.
