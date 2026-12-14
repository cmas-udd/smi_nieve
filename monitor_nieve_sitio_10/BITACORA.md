# Bitácora del monitor de nieve

Registro de lo que se ha hecho en la plataforma, las decisiones tomadas, lo que se encontró en los datos y lo que queda pendiente. Se actualiza al final de cada sesión de trabajo. Lo más nuevo va arriba en cada sección.

Sitio: https://cmas-udd.github.io/smi_nieve/monitor_nieve_sitio_10/index.html
Repositorio: https://github.com/cmas-udd/smi_nieve (la versión vigente es la carpeta `monitor_nieve_sitio_10`; las otras carpetas son versiones anteriores y no se tocan).

## Reglas acordadas

- No se elimina ni se cambia nada que ya exista sin que lo pida el equipo. Si algo nuevo choca con algo existente, se pregunta antes.
- Cada cambio entra por una solicitud (pull request) en GitHub; el equipo la revisa y la acepta con "Merge".
- La plataforma busca lluvia sobre nieve. La cámara de la UDD mira al Cerro Provincia, así que el cerro va destacado en "Datos por fecha", sin reemplazar lo que sigue a la cuenca elegida.
- De las fotos de la cámara solo cuenta el día; la hora del sello no se usa (el reloj está desfasado).
- Mapa de "Datos por fecha": parte con nieve MODIS, cámara y Cerro Provincia, ríos y subcuencas DGA prendidos; el resto apagado. En "Predicción" todas las capas parten apagadas, como antes.
- Período de estudio: junio a octubre de cada año.

## Registro de cambios

| Fecha | Solicitud | Qué se hizo |
|---|---|---|
| 2026-12-14 | [#17](https://github.com/cmas-udd/smi_nieve/pull/17) | Unificación: el chat, el pronóstico por altura y las cámaras en vivo pasan de la copia de prueba a `monitor_nieve_sitio_10` (mismas funciones, sin el aviso amarillo de prueba). Incluye también los PR #12 (notebook V5.4 con albedo en `notebooks/`) y #16 (foto diaria solo con luz de día). La carpeta `monitor_nieve_prueba_chat` no se borró; queda igual hasta que se decida. |
| 2026-12-10 | [#16](https://github.com/cmas-udd/smi_nieve/pull/16) | Foto diaria: GitHub atrasaba la tarea y las fotos del 9 y 10 de diciembre se tomaron de madrugada (00:41 y 03:12). Ahora el workflow intenta cada hora de 13 a 21 UTC y el script solo captura entre las 10:00 y las 18:00 de Chile. Además no guarda una imagen idéntica a la última de esa cámara (Bajo Zero repetía la misma miniatura). Las fotos nocturnas ya guardadas quedan en la rama, marcadas por su hora en `registro.csv`. Hasta ahora YouTube entrega solo la miniatura en vivo (yt-dlp no logra el cuadro desde GitHub) y La Fourchette falla. |
| 2026-12-10 | [#15](https://github.com/cmas-udd/smi_nieve/pull/15) | Corrida V5.4 nueva 20261209T155148Z, con MODIS completo (junio a octubre, 153 días) y las secciones 7C y 7D. `datos/bandas_2025.js` es la salida del notebook: albedo por banda de Sentinel-2 y Landsat en la fila de siempre (línea y círculos huecos), albedo MODIS diario en una fila nueva, y la serie satelital del Cerro Provincia (6 km, sobre 1.200 m, solo días con 30 % visible) en una fila nueva bajo la cámara. `datos/v5_2025.js` actualiza los episodios de fusión (FM06 6 a 19 sep, FM07 17 a 23 oct) y el resumen; fichas y reinicios no cambian (siguen 1 candidato ROS, 28 sep). Hito del 26 al 28 sep: MODIS en el Provincia baja de 26 % a 4 % con nieve. Sentinel-2 casi no cubre el Provincia (fracción visible mediana 0,2 %). El encabezado del resumen pasó de "Sentinel-2 y detecciones V5" a "Satélites y detecciones V5". |
| 2026-12-04 | [#14](https://github.com/cmas-udd/smi_nieve/pull/14) | Web de prueba, Predicción: sección "Cámaras en vivo" con 9 transmisiones (La Parva Mirador de Fabres; El Colorado Parador Pista y Mirador Cima; Valle Nevado Mirador, Góndola, Puerta del Sol, La Fourchette y Bajo Zero; Portillo Laguna del Inca), que se cargan al hacer clic. Foto diaria automática de esas cámaras: `.github/workflows/fotos_camaras.yml` (16:07 y 18:07 UTC) con `herramientas_comunes/guardar_fotos_camaras.py` y la lista `fotos_camaras.json`; las fotos van a la rama `fotos-camaras` (fotos/AAAA/MM/, 1.280 px) con `registro.csv`. Pendiente: pedir autorización y archivos 2025 a los centros, y revisar si Windy guarda el archivo 2025 de Portillo. |
| 2026-12-04 | [#13](https://github.com/cmas-udd/smi_nieve/pull/13) | Web de prueba, Predicción: panel "Pronóstico por altura, 16 días" (`assets/pronostico_altura.js`) para el Cerro Provincia (1.200, 1.900 y 2.750 m) y Portillo (2.550, 2.880 y 3.310 m), con GFS, ECMWF e ICON de Open-Meteo y la regla de la isoterma menos 280 m; muestra cuántos modelos dan lluvia. ECMWF no trae isoterma en Open-Meteo: se estima con la temperatura a 2 m y 6,5 °C/km. Enlace a snow-forecast.com (no permite extraer sus datos). El chat recibe la tabla. |
| 2026-12-04 | [#12](https://github.com/cmas-udd/smi_nieve/pull/12) | Notebook V5.4 guardado en `notebooks/` del repositorio. Se le agregaron las secciones 7C y 7D: albedo por banda de altura de todas las escenas (incluido MODIS diario) y serie del Cerro Provincia, exportadas a `bandas_2025.js` para la plataforma. No cambian detecciones. |
| 2026-12-04 | [#11](https://github.com/cmas-udd/smi_nieve/pull/11) | Resultados V5.4 de 2025 (`datos/v5_2025.js`: 27 fichas, 43 reinicios verificados, 18 eventos de precipitación, 7 episodios de fusión) en la fila V5 y el resumen del día. Hitos clave (`datos/hitos.js`, 9 hitos de 2025) marcados en el calendario, en una fila nueva de la línea de tiempo y arriba del resumen. En la web de prueba, el chat también los recibe. |
| 2026-12-04 | [#7](https://github.com/cmas-udd/smi_nieve/pull/7) | Web de prueba `monitor_nieve_prueba_chat` (copia del sitio_10) con chat de IA "Preguntar sobre estos datos" en Datos por fecha y Predicción. Cada persona usa su propia clave de Anthropic (la misma de "Comentar con IA"); responde solo con los datos de la página y puede ver la foto del día. Detalle en `LEEME_CHAT.txt` de esa carpeta. El sitio_10 no se tocó salvo esta bitácora. |
| 2026-12-04 | [#5](https://github.com/cmas-udd/smi_nieve/pull/5) | Capa "Disimilitud de embeddings, 2024 a 2025" en los dos mapas (apagada, valor al hacer clic). El GeoTIFF de GEE de 601 MB a 10 m se dejó en `datos/disimilitud_2024_2025.png` (100 m, 1,5 MB). |
| 2026-12-04 | [#4](https://github.com/cmas-udd/smi_nieve/pull/4) | Se devolvió lo de las cuencas: la fila "Línea de nieve observada" vuelve a seguir la cuenca elegida y "Subcuencas DGA" vuelve a partir prendida. La línea del Cerro Provincia quedó en su propia fila. |
| 2026-12-03 | [#3](https://github.com/cmas-udd/smi_nieve/pull/3) | Episodios de nieve vistos por la cámara (`datos/episodios_camaras.js`), Cerro Provincia como zona fija de MODIS con ficha del cerro en el resumen del día, fila MODIS del cerro en la línea de tiempo, campo de visión de la cámara en el mapa, capas por defecto. Se corrigió la observación del 22 de junio de 2025. |
| 2026-12-03 | [#2](https://github.com/cmas-udd/smi_nieve/pull/2) | Estaciones de la Red Hidrométrica DGA en los mapas (154, 102 vigentes, 57 en línea). Nieve MODIS de 2025 (1 de junio al 31 de agosto) desde los GeoTIFF diarios MOD10A1. |
| 2026-12-03 | [#1](https://github.com/cmas-udd/smi_nieve/pull/1) | Cámara UDD (190 fotos del 6 de junio al 15 de noviembre de 2025) y clima ERA5 diario del Cerro Provincia en "Datos por fecha". Tabla para modelar `datos/camaras/udd/dataset_2025.csv`. |

Versión de partida: commit `d949dfc` del 25 de noviembre de 2026.

## Datos que entraron y de dónde salen

| Dato | Archivo en el sitio | Origen | Cómo se regenera |
|---|---|---|---|
| Fotos de la cámara UDD | `datos/camaras.js`, `datos/camaras/udd/*.jpg` | Timelapse Bushnell `Timelapse_Maipo_2025.mp4` | `herramientas/preparar_camara.py` (lee la fecha del sello, alinea las fotos) |
| Nivel de nieve en cada foto | `datos/camaras/udd/observaciones_2025.csv` | Revisión visual foto a foto | Editar la planilla y volver a correr `preparar_camara.py` |
| Clima del Cerro Provincia | `datos/meteo_camaras.js` | Open-Meteo: ERA5 (archive) e isoterma del pronóstico histórico, cumbre 2.750 m y base 950 m | Para otros años la página lo pide sola desde el navegador |
| Episodios de la cámara | `datos/episodios_camaras.js` | Revisión de fotos cruzada con ERA5 y MODIS | Se editan a mano |
| Nieve MODIS 2025 | `datos/nieve_2025.js` | Carpeta `MODIS/` con `MODIS_AAAAMMDD.tif` (MOD10A1) | `python herramientas/preparar_nieve.py MODIS/` |
| Estaciones DGA | `datos/estaciones_dga.geojson` | Servicios ArcGIS del MOP `DGA/Red_Hidrometrica` y `DGA/ALERTAS` | Se descargó desde el navegador; si falta, la página consulta el servicio |
| Disimilitud 2024 a 2025 | `datos/disimilitud_2024_2025.png` | GEE, `disimilitud_nieve_2024_vs_2025.tif` | Ver README, sección "Disimilitud de embeddings" |
| Detecciones V5 2025 | `datos/v5_2025.js` | Drive SMI_nieve, carpeta de la corrida 20261204T134938Z (notebook V5.4): archivos 19, 23, 24 y 18 | Se transcribieron a mano; si hay una corrida nueva, rehacer el archivo con los mismos campos |
| Hitos clave | `datos/hitos.js` | Cruce de cámara, ERA5, MODIS y V5 | Se editan a mano |
| Tabla para modelar | `datos/camaras/udd/dataset_2025.csv` | Cámara + ERA5 + MODIS del Provincia + episodios, por día (25 may a 30 nov 2025, 59 columnas) | Se armó con scripts de la sesión; columnas explicadas en el README |

Métodos que conviene recordar:

- Nieve MODIS 2025: nieve si `NDSI_Snow_Cover` es 40 o más; nubes rellenadas con el día despejado más cercano (hasta 3 días); línea de nieve por cota óptima en celdas de 0,25° y en la zona fija del Cerro Provincia (6 km de la cumbre, sobre 1.200 m). En 2023 el relleno y las zonas venían de GEE.
- Lluvia a cada altura: horas con precipitación en que la isoterma menos 280 m queda sobre la altura (1.200, 1.900 y 2.750 m).
- Lluvia sobre nieve vista por la cámara: lluvia a la altura donde la última foto anterior mostraba nieve.
- Niveles de la cámara: 0 sin nieve, 1 solo la cresta, 2 parte alta, 3 hasta media ladera, 4 hasta el pie del cerro.

## Lo que se ha encontrado

- V5 2025 y la cámara coinciden: el único candidato a lluvia sobre nieve (28 sep, bajo 3.000 m) es el día en que la nieve del 26 ya no está en las fotos. La nevada del 15 de agosto que ERA5 da en el Provincia fue sobre 3.000 m según V5 (17 ago), por eso la cámara no la ve.

- En 7 de las 10 nevadas de 2025, la nieve nueva en la parte baja del Provincia y en el cordón de la derecha desaparece en un día, casi siempre con cielo despejado y aire seco, aunque la cumbre siga bajo 0 °C (ejemplo: 22 y 23 de junio).
- La excepción es la tormenta fría del 21 y 22 de agosto: nieve hasta el valle (MODIS, línea en 1.050 a 1.200 m), que duró 4 días en el cordón de la derecha y 6 en el Provincia.
- En primavera la nieve se va entera: la nevada del 26 de septiembre desapareció el 28, cumbre incluida, con 9 °C de máxima arriba.
- ERA5 a veces da nevadas que no ocurrieron en este cerro: el 15 de agosto calcula 23 mm de nieve y ni la cámara ni MODIS la ven.
- El 4 de octubre llovió en la cumbre (ERA5: 11 mm líquidos, isoterma hasta 3.740 m) sobre terreno sin nieve. El método de la isoterma menos 280 m da solo 2,1 mm: hay que revisar esa diferencia.
- MODIS no ve las franjas delgadas de nieve nueva en una ladera ni los días nublados (22 de junio: 97 % de nubes sobre el cerro); ahí la cámara aporta lo que el satélite no ve.
- Lluvia sobre nieve observada en 2025: poca, el 3 de agosto (1,8 mm a media ladera) y el 25 de septiembre (1 mm en la cumbre). Fue un año frío.

## Pendientes

- Revisar el candidato a lluvia sobre nieve del 28 de septiembre de 2025 con las fotos del 26 al 29 (V5 lo da con 94 píxeles y Landsat sin máscara de nubes).
- V5: la banda bajo 3.000 m casi no tiene reinicios verificados y ahí está el Provincia; probar una banda de 2.000 a 3.000 m o una corrida solo para el cerro. El primer filtro que más falla es la falta de escena despejada después del evento (169 casos): la cámara diaria puede cubrir ese hueco.
- Cargar los resultados por banda de V5 2025 (archivo 21, albedo por banda) para la fila de albedo, que hoy solo tiene 2022.

- Nieve MODIS de septiembre y octubre de 2025 (falta exportarla con el mismo formato).
- Línea de nieve 2025 por las mismas cuencas de 2023: falta el contorno de esas cuencas (o usar las subcuencas oficiales de la DGA). Hoy 2025 usa celdas de 0,25°.
- Series históricas de caudal de la DGA (por ejemplo Quebrada Ramón en recinto EMOS) para cruzarlas con la cámara y el clima.
- Confirmar qué cerro es cuál en las fotos (se asumió: izquierda Cerro Provincia, derecha un cordón más bajo, al fondo posiblemente el San Ramón) y el campo de visión real de la cámara (hoy aproximado en 55°).
- Revisar la diferencia entre la lluvia de ERA5 y la regla de la isoterma menos 280 m.
- En 2025 la tabla "Línea de nieve observada" del resumen lista 41 celdas y queda larga; se puede acortar si el equipo quiere.
- Empezar el modelo con `dataset_2025.csv` (la duración de la nieve nueva en la parte baja parece la variable que mejor separa los casos).

## Cómo seguir en una sesión nueva

Pedir a Claude que lea esta bitácora y el README antes de cambiar algo, y que al terminar agregue una fila al registro, actualice lo encontrado y los pendientes.
