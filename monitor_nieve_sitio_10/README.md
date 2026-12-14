# Monitor de nieve, Andes centrales

Lo hecho, lo encontrado y lo pendiente se registra en `BITACORA.md`.

Plataforma web estática (GitHub Pages) con dos partes:

| Página | Para qué sirve |
|---|---|
| `index.html`, Predicción | Probabilidad de lluvia sobre nieve y de polvo sobre nieve en los próximos 3 días para cada lugar de estudio, con sus consecuencias esperadas. Al elegir un lugar, el mapa marca con borde negro la subcuenca DGA donde se calcula su riesgo (la que contiene el punto de pronóstico de su cuenca de origen), el punto de pronóstico y la línea que lo une con el lugar; bajo el resumen se indica la subcuenca, el punto y las celdas de la grilla que caen dentro. Combina la susceptibilidad del lugar (catastro y fuentes de polvo) con la condición meteorológica pronosticada (Open-Meteo u OpenWeatherMap). |
| `fechas.html`, Datos por fecha | Todos los datos del proyecto alineados por fecha para compararlos, solo dentro del período de estudio (junio a octubre de cada año): se elige un año y se avanza día por día. Las fechas y los eventos fuera de esos meses no se muestran; si un enlace apunta a uno, la página avisa y abre el 1 de junio. Muestra el mapa del día (nieve MODIS, eventos del catastro, cuencas y capas de referencia), un resumen de lo que dice cada fuente ese día y una línea de tiempo comparada con el catastro, la precipitación y la isoterma de ERA5 por cuenca, la nieve y las nubes de MODIS, el albedo Sentinel-2, las detecciones V5 y columnas de un CSV propio (por ejemplo, resultados del notebook). Al elegir un evento se abre su ficha con lo que dicen las otras fuentes. Se puede descargar la tabla diaria del año en CSV. |

`estudios.html` queda como página de referencia (enlace al pie de las dos páginas). `explorar.html` y `revisar.html` ahora redirigen a `fechas.html`, así que los enlaces antiguos (por ejemplo `revisar.html?evento=81`) siguen funcionando.

La vista por fecha acepta `fechas.html?evento=ID` y `fechas.html?fecha=AAAA-MM-DD`. El período de estudio se cambia en `fechas.html` con `MES_INI` y `MES_FIN`.

## Publicar en GitHub Pages

1. Sube todo el contenido de esta carpeta a la raíz de un repositorio.
2. En el repositorio: Settings > Pages > Deploy from a branch, rama `main`, carpeta `/ (root)`.
3. La página queda en `https://<usuario>.github.io/<repositorio>/`.

## Capas de cuencas, ríos y caminos

| Capa | Fuente principal | Respaldo |
|---|---|---|
| Subcuencas y cuencas | División de cuencas DGA, servicio ArcGIS del MMA (`SIMBIO_DIVISION_CUENCA`) | ninguno |
| Ríos | Red hidrográfica MOP 1:250.000 (`MAPA_BASE/RED_HIDROGRAFICA`) | OpenStreetMap |
| Caminos | Red vial MOP, Dirección de Vialidad | Red vial estructurante MOP, luego OpenStreetMap |
| Estaciones DGA | Red Hidrométrica DGA (archivo del sitio, `datos/estaciones_dga.geojson`) | servicio ArcGIS del MOP `DGA/Red_Hidrometrica` |
| Faenas mineras | Capa "Faenas mineras" de la IDE de la Superintendencia del Medio Ambiente (empresa, faena, tipo, mineral, situación) | ninguno |
| Depósitos de relaves | Catastro de relaves de SERNAGEOMIN, publicado por la SMA (apagada por defecto) | ninguno |
| Volcanes activos | Ranking de riesgo de volcanes activos de SERNAGEOMIN | lista fija: Tupungato, Tupungatito, San José y Maipo |

Las páginas buscan primero los archivos en `datos/`. Si no están, consultan los servicios en vivo desde el navegador, lo que es más lento y puede fallar si un servicio no permite consultas desde otro sitio. Por eso conviene descargarlas una vez:

```
python herramientas/descargar_capas.py
```

El script usa solo la biblioteca estándar de Python, guarda en `datos/` las subcuencas, cuencas, ríos, caminos, faenas, relaves y volcanes, y luego hay que subir esa carpeta al repositorio. El panel "Capas" de cada mapa indica de qué fuente se cargó cada capa.

## Estaciones DGA

Las dos páginas tienen la capa "Estaciones DGA" (parte apagada). Son las 154 estaciones de la Red Hidrométrica de la DGA dentro del área de estudio, de los tipos que sirven para la nieve: fluviométricas, meteorológicas, nivométricas, glaciológicas, lagos y embalses y sedimentométricas (102 vigentes). Se dejaron fuera las de calidad de aguas y control de nivel de pozos.

- Color según lo que mide: morado nieve, azul caudal, verde agua glaciar, naranjo meteorología, azul oscuro embalse, café sedimentos. Borde oscuro: transmite en línea al mapa SAT de la DGA (57 estaciones). Las suspendidas se dibujan huecas.
- En el panel Capas se elige ver solo las vigentes o también las suspendidas, y filtrar por tipo.
- Al hacer clic: código BNA, qué mide, desde cuándo, altitud, subcuenca, área drenada y enlaces a los datos en línea y a los datos históricos de la DGA.
- En "Datos por fecha", el bloque de la cámara lista las estaciones vigentes cercanas (Quebrada Ramón en recinto EMOS, Mapocho en Los Almendros, río Molina, Cerro Calán, entre otras); al hacer clic en una, el mapa va a esa estación.

`datos/estaciones_dga.geojson` sale de los servicios ArcGIS del MOP `DGA/Red_Hidrometrica` (ficha de cada estación) y `DGA/ALERTAS` (estaciones en línea), agrupado por código BNA. Si el archivo falta, la página consulta `DGA/Red_Hidrometrica` en vivo.

## Grilla sobre toda el área de estudio

Además de un punto por cuenca alta, la página de predicción pide a Open-Meteo una grilla de 144 puntos cada 0,15° (unos 15 km) que cubre todo el cuadro de estudio. En cada punto se evalúa, con su propia altura, si llovería sobre nieve (el punto está sobre la nieve previa y bajo la línea de nieve en tormenta) o si llegaría polvo desde las fuentes cercanas. Las celdas se pintan según la probabilidad y cada subcuenca toma el valor de su celda más alta. La grilla pide solo 6 variables y se guarda una hora en el navegador para no superar el límite gratuito de Open-Meteo (10.000 consultas diarias). La lista de puntos está en `datos/grilla_open_meteo.txt`.

## Variables de Open-Meteo

Consulta por cuenca con 3 días pasados y 4 de pronóstico, viento en m/s y hora de Chile.

- Por hora: temperatura, humedad relativa, probabilidad de precipitación, precipitación, lluvia, chubascos, nieve, espesor de nieve, nubosidad, viento y ráfagas a 10 m, humedad del suelo (0-1 y 9-27 cm), isoterma 0 °C, vapor de agua total, temperatura de bulbo húmedo, CAPE, altura de la capa límite, horas de sol y radiación solar; en altura, temperatura a 850, 700, 600 y 500 hPa, humedad a 700 hPa, viento a 700 y 500 hPa y altura geopotencial a 700 y 500 hPa.
- Actuales: temperatura, precipitación, lluvia, nieve, viento, nubosidad e isoterma.
- Diarias: precipitación, lluvia y nieve del día, horas con precipitación, temperatura máxima y mínima, ráfaga máxima, dirección dominante y radiación del día.

Cómo se usan: si el modelo no entrega la isoterma, se calcula desde el perfil de temperatura en altura; la nieve previa baja a la cota de la nevada de los últimos 3 días; el polvo pesa menos con aire húmedo; el vapor de agua y el CAPE se informan como señales de río atmosférico y de tormentas convectivas. Si la consulta completa falla, se usa una reducida. El pronóstico de las 4 cuencas se puede descargar en CSV desde "Datos meteorológicos de entrada".

## Comentarios con IA

Al elegir un lugar, el botón del recuadro "Comentario" interpreta la predicción en un párrafo.

- Sin clave: comentario automático armado con las variables (qué la empuja, qué la limita, consecuencias más frecuentes). No usa servicios externos.
- Con clave de Anthropic: el comentario lo escribe un modelo de IA (`claude-haiku-5-5`, configurable en `assets/comun.js`, `IA_MODELO`). La clave se ingresa en "Datos meteorológicos de entrada" y queda guardada solo en ese navegador; nunca se escribe en el código, porque el sitio es público. Solo se envían los datos de la predicción. Cada comentario usa créditos de la cuenta de esa clave.

## Clave de OpenWeatherMap

La clave gratuita (plan Free, pronóstico de 5 días cada 3 horas) se puede ingresar en la página, donde queda guardada solo en ese navegador, o escribirla en `assets/comun.js` (`OWM_API_KEY`). Si se escribe en el archivo, queda visible para cualquiera que vea el código del sitio. Una clave nueva puede tardar hasta 2 horas en activarse.

## Método de la predicción (modelo inicial por reglas)

Probabilidad = condición meteorológica x (0,35 + 0,65 x susceptibilidad).

- Lluvia sobre nieve. Susceptibilidad: tasa anual de eventos del catastro en el lugar (lluvia sobre nieve 1, tormenta cálida 0,6, avalancha 0,3). Condición: precipitación que cae sobre nieve existente según la isoterma 0 °C menos 280 m, ponderada por el espesor de la franja.
- Polvo sobre nieve. Susceptibilidad: faenas mineras activas y fuentes documentadas a menos de 35 km, ponderadas por distancia. Condición: horas secas con viento de 6 m/s o más soplando desde una fuente hacia la cuenca, con nieve presente.
- Consecuencias: frecuencia con que cada consecuencia (aluvión, crecida, corte de agua, cierre de ruta, aislados, avalancha, cortes de luz) aparece en los eventos pasados del lugar, multiplicada por la probabilidad.
- Línea de nieve previa: valor de referencia mensual corregible en la página; debe reemplazarse por la línea de nieve observada.
- Siguiente paso: reemplazar las reglas por un modelo entrenado con el catastro, las escenas satelitales y ERA5, validado con años no usados para entrenar.

## Ubicación de los eventos

Cada evento del catastro se ubicó en el lugar más preciso que menciona la noticia (localidad, tramo de ruta, quebrada), con un nivel de precisión y un radio de incertidumbre: punto exacto (500 m), localidad (2 km), sector (6 km), comuna o cuenca (15 km). Las coordenadas vienen de GeoNames, Wikipedia u otras fuentes citadas; las estimadas quedan marcadas "por verificar". La tabla completa está en `datos/eventos_geolocalizados_v2.csv`.

## Nieve diaria MODIS y línea de nieve por año

GEE exporta una carpeta con un GeoTIFF por día (`nieve_dia_AAAA_MM_DD.tif`, bandas `nieve` con las nubes rellenadas en GEE y `nieve_sin_relleno`; valores 0 nubes o sin dato, 1 sin nieve, 2 nieve) y el CSV `linea_nieve_AAAA_jun_oct.csv` con la línea de nieve diaria por zona y ladera. Para agregar un año al sitio:

```
pip install numpy rasterio
python herramientas/preparar_nieve.py nieve_linea_diaria/
```

El script reproyecta las imágenes a Web Mercator para que calcen con el mapa y guarda en `datos/` un archivo por año, `nieve_AAAA.js` (clases sin rellenar y con relleno de GEE, estadísticas diarias y línea de nieve), y la lista de años en `nieve_indice.js`. Son archivos .js para que la página funcione también abierta desde el computador con doble clic, donde el navegador no deja leer .json ni .bin. También acepta el formato anterior (un GeoTIFF con una banda por día). Ya vienen incluidos 2023 (junio a octubre) y 2025 (junio a agosto).

La fecha se elige en un calendario que marca los días con noticia (con el color del tipo de evento) y lista las noticias del mes. En el mapa, los botones de abajo a la izquierda prenden y apagan la nieve del día, la línea de nieve por zona y los eventos. En el panel Capas se elige cómo mostrar las nubes: relleno de GEE, último día despejado de cada píxel (en tormentas largas muestra la nieve de antes de la tormenta) o sin rellenar.

### 2025: MODIS diario sin pasar por el CSV de GEE

2025 (1 de junio al 31 de agosto) viene de una carpeta con un GeoTIFF por día, `MODIS_AAAAMMDD.tif`, exportado de MOD10A1 con las bandas `NDSI_Snow_Cover` (nubes como vacío), `NDSI`, `Snow_Albedo_Daily_Tile`, `elevation`, `slope`, `aspect` y `TRI`. Con esa carpeta el script hace todo:

```
python herramientas/preparar_nieve.py MODIS/
```

- Nieve si `NDSI_Snow_Cover` es 40 o más (el mismo umbral de `gee_embeddings_cambio.js`); bajo 40, sin nieve; vacío, nubes.
- Relleno de nubes: cada píxel nublado toma el valor del día despejado más cercano, hasta 3 días antes o después (primero el anterior). En la página aparece como "nubes rellenadas con el día despejado más cercano"; 2023 sigue mostrando el relleno de GEE.
- Línea de nieve por celda de 0,25° (unos 25 km) y ladera, con el mismo método de cota óptima del CSV de GEE, sobre las clases rellenas y las alturas de la banda `elevation`. Se usan las celdas con al menos 1.000 píxeles y 300 sobre 2.000 m (41 celdas). La cota se busca solo entre la altura más baja y la más alta de la celda: si todo está nevado, la línea queda en el punto más bajo. Sobre 50 % de nubes después del relleno, el día queda como "nubes". Después se aplica la misma revisión de calidad de abajo.
- Las constantes están al inicio del script (`UMBRAL_NDSI`, `RELLENO_DIAS`, `CELDA_GRADOS`, etc.).
- Además de las celdas se calcula una zona fija, el Cerro Provincia: los píxeles a menos de 6 km de la cumbre y sobre 1.200 m (`ZONAS_FIJAS` al inicio del script). Va primera en la lista de zonas y tiene su propia fila en la línea de tiempo; la zona por defecto sigue siendo la de la cuenca elegida. Para ella también se guarda, día a día, el % con nieve de todo el cerro y de la cara que ve la cámara (laderas orientadas hacia la UDD, ±70°), con y sin relleno, el % de nubes y si la cumbre tiene nieve (`linea.detalle_fijas` en `nieve_2025.js`).
- La tabla `datos/camaras/udd/dataset_2025.csv` trae esos datos del Cerro Provincia en las columnas `modis_*`.

Revisión de calidad de la línea de nieve que aplica el script (constantes al inicio de `preparar_nieve.py`):

- Si una zona tiene "ok" pero menos de 2 % de nieve visible, la línea queda en la cumbre de la zona y no significa nada: pasa a `sin_nieve`.
- Si el error de clasificación supera 15 %, la línea se marca `dudosa` y se dibuja con un círculo vacío.
- Las zonas de menos de 1.000 píxeles (unos 250 km²) no se muestran.

Las zonas se nombran con la subcuenca DGA que contiene su centro cuando `datos/subcuencas.geojson` está cargado; si el CSV trae una columna `nombre`, se usa esa.

La meteorología de la vista por fecha se pide al reanálisis ERA5 de Open-Meteo desde el navegador (precipitación y temperatura horarias en el punto alto de cada cuenca; la isoterma se estima con 6,5 °C por km) y se guarda en el navegador para no repetir la consulta.

## Cámaras fijas

La vista por fecha muestra las fotos de cámaras fijas que miran la cordillera. Por ahora hay una: la cámara de la Universidad del Desarrollo (San Carlos de Apoquindo), que mira hacia el Cerro Provincia, en la Sierra de Ramón, con fotos del 6 de junio al 15 de noviembre de 2025 (190 fotos en 141 días; la página muestra solo junio a octubre).

- Resumen del día: la foto del día (si hay varias, se pasan con las flechas) y el nivel de nieve observado. Si no hay foto, botones a la foto anterior y siguiente.
- Línea de tiempo: fila "Nieve vista desde la cámara UDD", con una barra por día para el Cerro Provincia (macizo de la izquierda) y un punto para el cordón de la derecha. Las barras tenues son días con bruma o cielo cubierto.
- Mapa: la cámara, el Cerro Provincia y la línea de vista (capa "Cámaras fijas").
- Descarga CSV: columnas `camara_udd_nieve_provincia`, `camara_udd_nieve_derecha`, `camara_udd_nieve_fondo`, `camara_udd_cielo` y `camara_udd_fotos`.

Niveles de nieve, observados a ojo en cada foto: 0 sin nieve, 1 solo la cresta, 2 parte alta, 3 hasta media ladera, 4 hasta el pie del cerro. También se anota si la cumbre del fondo (en el portezuelo) tiene nieve y el cielo (despejado, nubes, bruma o cubierto). El valor del día es el máximo de sus fotos. La hora del sello de la cámara no se usa porque el reloj está desfasado; solo cuenta el día.

Para agregar otro timelapse:

```
pip install opencv-python-headless numpy pytesseract
python herramientas/preparar_camara.py timelapse.mp4 --camara udd --anio 2026
```

La primera vez crea `datos/camaras/udd/observaciones_2026.csv` con la fecha leída del sello de cada foto. Se revisan las fechas y se completan los niveles, y al correrlo de nuevo alinea las fotos, las guarda en `datos/camaras/udd/` y actualiza `datos/camaras.js`. Las observaciones de 2025 están en `datos/camaras/udd/observaciones_2025.csv`.

### El Cerro Provincia en Datos por fecha

El mapa de Datos por fecha parte con la nieve MODIS, la cámara con el Cerro Provincia, los ríos y las subcuencas DGA; las demás capas se prenden en el panel Capas o con los botones del mapa. La fila "Línea de nieve observada" sigue la cuenca elegida, como antes; la línea del Cerro Provincia tiene su propia fila junto a la cámara.

Como la cámara mira al Cerro Provincia, la página lo pone al centro cuando el año tiene fotos: el resumen del día parte con una ficha del cerro (lo que ve la cámara, lo que ve MODIS en la cara que mira la cámara y la línea de nieve, y el clima ERA5 de la cumbre), con un botón para verlo en el mapa. La línea de tiempo muestra la línea de nieve del Provincia y, bajo la fila de la cámara, el % de nieve MODIS en la cara que ve la cámara. En el mapa, la capa "Cámara UDD y Cerro Provincia" dibuja el nombre del cerro, el campo de visión aproximado de la cámara y el círculo de 6 km donde se resume MODIS.

### Episodios de la cámara

`datos/episodios_camaras.js` guarda los episodios que se ven al revisar las fotos día a día, cruzados con ERA5 y MODIS: nevadas cuya nieve baja desaparece en uno o dos días, la nieve que más duró, nevadas que ERA5 calcula y que la cámara no ve, y lluvia en la cumbre. En "Datos por fecha" aparecen como franjas de color en la fila de la cámara, en la ficha del día (con la explicación completa) y como lista del año para saltar a cada uno. La tabla `dataset_2025.csv` y la descarga CSV traen la columna `episodio`. Para agregar uno se copia un bloque del archivo con sus fechas, tipo (`rapido`, `lento`, `no_vista`, `lluvia`), título y texto.

### Clima de las cámaras (para pensar en predecir)

Junto a cada cámara se muestra el clima diario del cerro que mira, del reanálisis ERA5 de Open-Meteo, en dos puntos: la cumbre del Cerro Provincia (2.750 m) y la base, junto a la cámara (950 m). La isoterma 0 °C viene del pronóstico histórico de Open-Meteo (`historical-forecast-api`). Días en hora de Chile.

- Resumen del día: precipitación, lluvia según la isoterma a tres alturas, isoterma, temperatura en la cumbre y en la base, humedad, nubes, viento, vapor de agua y CAPE. Si llovió a la altura donde la cámara veía nieve en la foto anterior, aparece un aviso de posible lluvia sobre nieve.
- Línea de tiempo, bajo la fila de la cámara: precipitación (total y la que cae como lluvia a 1.900 m, con un rombo en los días de posible lluvia sobre nieve), isoterma 0 °C con líneas de referencia en 1.200, 1.900 y 2.750 m, y temperatura mínima a máxima en la cumbre.
- `datos/meteo_camaras.js` trae 2025 ya calculado (25 de mayo al 30 de noviembre). Para otros años la página pide los datos a Open-Meteo desde el navegador con el mismo cálculo y los guarda en ese navegador, así que se ve el clima del Cerro Provincia en cualquier año aunque no haya fotos.

Cómo se calcula la lluvia a cada altura: en cada hora con precipitación (0,1 mm o más), se cuenta como lluvia en una altura si la isoterma menos 280 m queda sobre ella (el mismo desfase entre isoterma y línea de nieve que usa la predicción). Alturas: pie del cerro 1.200 m, media ladera 1.900 m, cumbre 2.750 m.

Posible lluvia sobre nieve: lluvia en la altura que la cámara veía nevada en la última foto anterior (nivel 1 o 2: cumbre; 3: 1.900 m; 4: 1.200 m). Es un indicador para revisar, no una medición.

`datos/camaras/udd/dataset_2025.csv` es la tabla diaria lista para un notebook: todo el clima, sumas de 3 días, la observación de la cámara de ese día, el nivel previo, el cambio de nivel y la lluvia sobre nieve. Columnas del clima:

| Columna | Qué es |
|---|---|
| `pp_mm`, `lluvia_mm`, `nieve_cm`, `horas_pp` | precipitación del día en la cumbre, parte líquida, nieve caída y horas con precipitación |
| `t_max_cumbre`, `t_min_cumbre`, `t_med_cumbre` | temperatura a 2.750 m (°C) |
| `t_max_base`, `t_min_base`, `pp_base_mm` | temperatura y precipitación junto a la cámara |
| `hr_med`, `nubes_med` | humedad relativa y nubosidad medias (%) |
| `viento_med`, `rafaga_max`, `viento_dir` | viento medio y ráfaga (m/s), dirección dominante (grados, desde donde sopla) |
| `radiacion_mj` | radiación solar del día (MJ/m²) |
| `nieve_suelo_era5_cm` | espesor de nieve de ERA5 en la celda (gruesa, de referencia) |
| `iso_med`, `iso_max`, `iso_min`, `iso_con_pp` | isoterma 0 °C (m): media, máxima, mínima y media en las horas con precipitación |
| `lluvia_pie_mm`, `lluvia_media_mm`, `lluvia_cumbre_mm` y sus `horas_lluvia_*` | lluvia según la isoterma a 1.200, 1.900 y 2.750 m |
| `t850_med`, `t700_med` | temperatura a 850 y 700 hPa (°C) |
| `vapor_max_mm`, `cape_max` | vapor de agua total máximo (señal de río atmosférico) y CAPE máximo |
| `pron_pp_mm`, `pron_lluvia_mm`, `pron_nieve_cm` | lo mismo según el pronóstico histórico, para comparar con lo que se habría pronosticado |

## Disimilitud de embeddings, 2024 a 2025

Capa de los dos mapas (parte apagada): cuánto cambió cada lugar de la zona nival entre los embeddings anuales de 2024 y 2025, calculado en GEE (`disimilitud_nieve_2024_vs_2025.tif`, 10 m, UTM 19S, banda `dissimilarity`, valores entre 0 y 0,48; mediana 0,019 y percentil 95 de 0,05).

- `datos/disimilitud_2024_2025.png` es la misma imagen promediada a 100 m y reproyectada a Web Mercator (1,5 MB en vez de 601 MB). Cada píxel guarda la disimilitud × 1000 (0 a 254) y 255 fuera de la zona nival.
- La página la colorea de amarillo (0) a rojo oscuro (0,10 o más) y, con la capa prendida, un clic en el mapa muestra el valor del lugar.
- Para regenerarla con otro GeoTIFF: reproyectar a EPSG:3857 con píxel de 100 m y promedio, multiplicar por 1000, guardar como PNG en escala de grises con 255 como sin dato, y actualizar `DISIMILITUD` al inicio de esa sección de `assets/comun.js` (ancho, alto y esquina superior izquierda).

## Embeddings y lugares de cambio

`herramientas/gee_embeddings_cambio.js` se pega en el Code Editor de Google Earth Engine. Usa los embeddings anuales de AlphaEarth (`GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL`, 64 bandas, 10 m) para:

1. Calcular el cambio de cada píxel entre años consecutivos, de dos formas:
   - por año: un mapa y puntos GPS para cada par de años (2017 a 2018, 2018 a 2019, ...), con el umbral de ese año (`lugares_cambio_por_anio.geojson`, `cambio_resumen_por_anio.csv`, `cambio_por_anio_30m.tif` con una banda por año);
   - resumen: el mayor cambio del período y el año en que ocurrió (`lugares_cambio.geojson`).
   Por defecto el umbral es el percentil 99 de cada año; con `UMBRAL_CAMBIO_FIJO` se usa el mismo valor en todos los años para compararlos.
2. Exportar los embeddings y el terreno para entrenar la IA en el notebook: en cada lugar de cambio (año anterior y año del cambio, `embeddings_lugares_cambio.csv`) y en una muestra pareja de la cordillera para cada año (`embeddings_muestra_cordillera.csv`).

El script no usa el catastro de eventos de prensa, que es una fuente independiente. El cruce con los eventos, las detecciones satelitales y las estaciones se hace en el notebook, que entregará `puntos_susceptibles.geojson`.

Los GeoJSON se copian a `datos/` y aparecen solos como capas en los mapas. La capa de lugares de cambio tiene un selector para ver un año, todos los años juntos o el resumen.

## Archivos

```
index.html            Predicción
fechas.html           Datos por fecha
estudios.html         Estudios de referencia
explorar.html, revisar.html   redirigen a fechas.html
assets/estilo.css     estilos comunes
assets/comun.js       configuración, carga de capas, mapa y gráficos
assets/datos.js       temporada 2022 (preliminar) y catastro de eventos
assets/estudios.js    estudios de referencia
datos/                capas GeoJSON, nieve MODIS por año y catastro en CSV
herramientas/descargar_capas.py
herramientas/preparar_nieve.py
herramientas/gee_embeddings_cambio.js
herramientas/preparar_camara.py   fotos de cámaras fijas
datos/camaras.js, datos/camaras/   fotos y observaciones de las cámaras, dataset diario
datos/meteo_camaras.js            clima diario del cerro que mira cada cámara (ERA5)
datos/estaciones_dga.geojson      estaciones de la Red Hidrométrica DGA en el área de estudio
```

## Chat, pronóstico por altura y cámaras en vivo (unificado el 14 de diciembre de 2026)

Antes estaban solo en la copia `monitor_nieve_prueba_chat`; ahora son parte de este sitio.

- Chat "Preguntar sobre estos datos" (`assets/chat.js`), debajo del mapa en Datos por fecha y en Predicción. Cada persona usa su propia clave de Anthropic (la misma de "Comentar con IA"), guardada solo en su navegador; responde solo con lo que muestra la página: la fecha elegida, 21 días alrededor, el mapa como imagen, la foto de la cámara, V5 y los hitos. Sabe cuándo cambias de día y puede comparar fechas.
- Pronóstico por altura a 16 días (`assets/pronostico_altura.js`), al final de Predicción: lluvia o nieve por altura en el Cerro Provincia y Portillo según GFS, ECMWF e ICON (Open-Meteo), con la regla de la isoterma menos 280 m.
- Cámaras en vivo (`assets/camaras_vivo.js`), al final de Predicción: La Parva, El Colorado, Valle Nevado y Portillo. Una foto diaria de cada una se guarda en la rama `fotos-camaras` (workflow `.github/workflows/fotos_camaras.yml`).

