# Notebooks

`Clasificacion_alteraciones_nieve_Andes_v5_4_2025.ipynb`: notebook V5.4 que clasifica las alteraciones espectrales de la nieve (Sentinel-2, Landsat y MODIS, con ERA5-Land y GPM). Se corre en Google Colab con los datos en `MyDrive/SMI_nieve/AAAA/`.

- Versión original: el primer commit de este archivo (4 de diciembre de 2026).
- Secciones 7C y 7D (agregadas el 4 de diciembre de 2026): albedo, NDSI y fracción con nieve por banda de altura para todas las escenas, y la misma información en un círculo de 6 km alrededor del Cerro Provincia (sobre 1.200 y 2.000 m). Solo leen y exportan; no cambian ninguna detección.
- Salida para la plataforma: `audit_v5_4/<corrida>/plataforma/bandas_2025.js`, que va en `monitor_nieve_sitio_10/datos/`.

Los resultados de cada corrida quedan en Drive (`SMI_nieve/2025/audit_v5_4/<corrida>/`), no en este repositorio. La corrida usada en la plataforma está anotada en `monitor_nieve_sitio_10/BITACORA.md`.
