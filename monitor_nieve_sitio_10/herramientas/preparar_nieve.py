#!/usr/bin/env python3
"""
Convierte la nieve diaria exportada desde Google Earth Engine en los archivos
que usa la página "Datos por fecha".

Entradas aceptadas (valores 0 = nubes o sin dato, 1 = sin nieve, 2 = nieve):
  a) una carpeta con un GeoTIFF por día, nieve_dia_AAAA_MM_DD.tif, con dos bandas:
     "nieve" (nubes rellenadas en GEE) y "nieve_sin_relleno" (tal como se ve).
     Si la carpeta trae linea_nieve_*.csv, también se procesa la línea de nieve.
  b) un GeoTIFF con una banda por día llamada dAAAA_MM_DD (formato anterior).
  c) una carpeta con un GeoTIFF por día, MODIS_AAAAMMDD.tif, exportado de MOD10A1 con las
     bandas NDSI_Snow_Cover (nubes como NaN), elevation y aspect. Aquí el script hace todo:
     nieve si NDSI_Snow_Cover >= UMBRAL_NDSI, relleno de nubes con el día despejado más
     cercano (hasta RELLENO_DIAS antes o después) y línea de nieve por celda y ladera con el
     método de cota óptima, igual que el CSV de GEE.

Salida en datos/:
  nieve_AAAA.js     todo el año en un archivo: fechas, grilla, estadísticas diarias,
                    clases sin rellenar y con relleno de GEE (4 píxeles por byte,
                    comprimidas) y la línea de nieve por zona y ladera (si hay CSV)
  nieve_indice.js   años disponibles

Se guardan como .js para que la página funcione también abierta desde el
computador (file://), donde el navegador no deja leer archivos .json o .bin.

La imagen se reproyecta a Web Mercator (EPSG:3857), la proyección de los mapas
del sitio, para que calce exacto sobre el mapa base.

Uso (desde la carpeta del sitio):
  python herramientas/preparar_nieve.py nieve_linea_diaria/
  python herramientas/preparar_nieve.py nieve_imagen_2023_jun_oct.tif
  python herramientas/preparar_nieve.py carpeta/ --linea otra_linea.csv
  python herramientas/preparar_nieve.py MODIS/          (carpeta con MODIS_AAAAMMDD.tif)

Requiere: numpy y rasterio (pip install numpy rasterio).
"""
import argparse
import base64
import csv
import glob
import json
import os
import re
import zlib

import numpy as np
import rasterio
from rasterio.warp import Resampling, calculate_default_transform, reproject, transform_bounds

# Revisión de calidad de la línea de nieve (se documenta en el README):
NIEVE_MIN_PCT = 2.0      # con menos nieve visible, la "línea" queda en la cumbre de la zona: se marca sin_nieve
ERROR_DUDOSO_PCT = 15.0  # sobre este error de clasificación la línea se muestra como dudosa
PIXELES_MIN = 1000       # zonas más chicas (unos 250 km²) no se muestran por defecto

# Solo para carpetas MODIS_AAAAMMDD.tif (formato c):
UMBRAL_NDSI = 40         # NDSI_Snow_Cover desde el que un píxel cuenta como nieve (igual que gee_embeddings_cambio.js)
RELLENO_DIAS = 3         # una nube se rellena con el día despejado más cercano, hasta 3 días antes o después
CELDA_GRADOS = 0.25      # tamaño de las celdas donde se calcula la línea de nieve
ALTURA_MIN_CELDA = 2000  # una celda se usa si tiene al menos PIXELES_ALTOS_MIN píxeles sobre esta altura
PIXELES_ALTOS_MIN = 300
DESPEJADO_MIN = 200      # píxeles sin nubes que necesita una celda para calcular la línea
NUBES_MAX_PCT = 50.0     # sobre este % de nubes (después del relleno) la línea queda como "nubes"
# Zonas fijas que se calculan además de las celdas (van primero en la lista). "camara" es desde dónde
# se fotografía el cerro: con ella se separa la cara visible (laderas que miran hacia la cámara, ±70°).
ZONAS_FIJAS = [
    {"id": "Cerro Provincia", "lat": -33.4269, "lon": -70.4344, "alt": 2750, "radio_km": 6.0, "alt_min": 1200,
     "camara": {"lat": -33.3916, "lon": -70.5011}},
]


def fecha_de(texto):
    m = re.search(r"(\d{4})[_-](\d{2})[_-](\d{2})", texto or "")
    return f"{m.group(1)}-{m.group(2)}-{m.group(3)}" if m else None


def leer_carpeta(carpeta):
    archivos = sorted(glob.glob(os.path.join(carpeta, "nieve_dia_*.tif")))
    if not archivos:
        raise SystemExit("La carpeta no tiene archivos nieve_dia_AAAA_MM_DD.tif")
    fechas, crudas, gee = [], [], []
    perfil = None
    for f in archivos:
        with rasterio.open(f) as src:
            if perfil is None:
                perfil = (src.crs, src.transform, src.width, src.height, src.bounds, src.res)
            elif (src.width, src.height, src.transform) != (perfil[2], perfil[3], perfil[1]):
                raise SystemExit(f"{os.path.basename(f)} no tiene la misma grilla que el primer archivo")
            nombres = list(src.descriptions)
            b = src.read()
            i_cruda = nombres.index("nieve_sin_relleno") if "nieve_sin_relleno" in nombres else (1 if src.count > 1 else 0)
            i_gee = nombres.index("nieve") if "nieve" in nombres else 0
            crudas.append(b[i_cruda]); gee.append(b[i_gee])
        fechas.append(fecha_de(os.path.basename(f)))
    orden = np.argsort(fechas)
    fechas = [fechas[i] for i in orden]
    return fechas, np.stack([crudas[i] for i in orden]), np.stack([gee[i] for i in orden]), perfil


def leer_tif(ruta):
    with rasterio.open(ruta) as src:
        fechas = []
        for i, n in enumerate(src.descriptions):
            f = fecha_de(n)
            if not f:
                raise SystemExit(f"La banda {i + 1} no tiene fecha en el nombre ({n!r}); se esperaba dAAAA_MM_DD.")
            fechas.append(f)
        return fechas, src.read(), None, (src.crs, src.transform, src.width, src.height, src.bounds, src.res)


def leer_modis(carpeta):
    """Carpeta con MODIS_AAAAMMDD.tif (MOD10A1). Devuelve clases crudas, rellenas, perfil y el terreno."""
    archivos = sorted(glob.glob(os.path.join(carpeta, "MODIS_*.tif")))
    fechas, crudas, perfil, elev, aspecto = [], [], None, None, None
    for f in archivos:
        m = re.search(r"MODIS_(\d{4})(\d{2})(\d{2})", os.path.basename(f))
        if not m:
            continue
        with rasterio.open(f) as src:
            if perfil is None:
                perfil = (src.crs, src.transform, src.width, src.height, src.bounds, src.res)
            elif (src.width, src.height, src.transform) != (perfil[2], perfil[3], perfil[1]):
                raise SystemExit(f"{os.path.basename(f)} no tiene la misma grilla que el primer archivo")
            n = list(src.descriptions)
            ndsi = src.read(n.index("NDSI_Snow_Cover") + 1).astype("float32")
            if elev is None:
                elev = src.read(n.index("elevation") + 1).astype("float32")
                aspecto = src.read(n.index("aspect") + 1).astype("float32") if "aspect" in n else None
        c = np.zeros(ndsi.shape, np.uint8)
        ok = np.isfinite(ndsi) & np.isfinite(elev)
        c[ok & (ndsi < UMBRAL_NDSI)] = 1
        c[ok & (ndsi >= UMBRAL_NDSI)] = 2
        crudas.append(c); fechas.append(f"{m.group(1)}-{m.group(2)}-{m.group(3)}")
    if not fechas:
        raise SystemExit("La carpeta no tiene archivos MODIS_AAAAMMDD.tif")
    orden = np.argsort(fechas)
    fechas = [fechas[i] for i in orden]
    cruda = np.stack([crudas[i] for i in orden])
    # Relleno de nubes: el día despejado más cercano, primero el anterior (k días antes, luego k días después).
    rellena = cruda.copy()
    for k in range(1, RELLENO_DIAS + 1):
        for d in (-k, k):
            for i in range(len(fechas)):
                j = i + d
                if 0 <= j < len(fechas):
                    hueco = (rellena[i] == 0) & (cruda[j] > 0)
                    rellena[i][hueco] = cruda[j][hueco]
    return fechas, cruda, rellena, perfil, elev, aspecto


def linea_desde_modis(fechas, clases, cruda, perfil, elev, aspecto, anio, origen):
    """Línea de nieve diaria por celda y ladera, método de cota óptima (mínimo error de clasificación)."""
    from rasterio.warp import transform as transformar
    crs, tr, W, H = perfil[0], perfil[1], perfil[2], perfil[3]
    cols, filas = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
    xs, ys = tr * (cols.ravel(), filas.ravel())
    lon, lat = transformar(crs, "EPSG:4326", list(xs), list(ys))
    lon = np.array(lon).reshape(H, W); lat = np.array(lat).reshape(H, W)
    valido = np.isfinite(elev)
    ci = np.floor((lat - lat[valido].min()) / CELDA_GRADOS).astype(int)
    cj = np.floor((lon - lon[valido].min()) / CELDA_GRADOS).astype(int)
    norte = np.zeros(elev.shape, bool)
    if aspecto is not None:
        norte = np.isfinite(aspecto) & ((aspecto >= 270) | (aspecto < 90))
    LADERAS, CALIDADES = ["todas", "norte", "sur"], ["ok", "dudosa", "nubes", "sin_nieve", "sin_datos"]
    bins = np.arange(0, 7050, 50)
    zonas, mascaras, fijas = [], [], []
    for zf in ZONAS_FIJAS:
        dy = (lat - zf["lat"]) * 111.2
        dx = (lon - zf["lon"]) * 111.2 * np.cos(np.radians(zf["lat"]))
        z = valido & (np.hypot(dx, dy) <= zf["radio_km"]) & (np.nan_to_num(elev) >= zf["alt_min"])
        if z.sum() < 50:
            continue
        cara = np.zeros(z.shape, bool)
        if zf.get("camara") and aspecto is not None:
            c0 = zf["camara"]
            rumbo = (np.degrees(np.arctan2((c0["lon"] - zf["lon"]) * np.cos(np.radians(zf["lat"])), c0["lat"] - zf["lat"])) + 360) % 360
            dif = np.abs(((aspecto - rumbo) + 180) % 360 - 180)
            cara = z & np.isfinite(aspecto) & (dif <= 70)
        cumbre = np.unravel_index(np.argmin(np.where(z, np.hypot(dx, dy), np.inf)), z.shape)
        zonas.append({"id": zf["id"], "lat": zf["lat"], "lon": zf["lon"], "nombre": zf["id"], "pixeles": int(z.sum()),
                      "pequena": False, "fija": True, "radio_km": zf["radio_km"], "alt_min": zf["alt_min"]})
        mascaras.append(z)
        fijas.append((zf, z, cara, cumbre))
    for a in sorted(set(zip(ci[valido], cj[valido]))):
        z = valido & (ci == a[0]) & (cj == a[1])
        if z.sum() < PIXELES_MIN or (elev[z] >= ALTURA_MIN_CELDA).sum() < PIXELES_ALTOS_MIN:
            continue
        la, lo = float(lat[z].mean()), float(lon[z].mean())
        zonas.append({"id": f"Celda {la:.2f}, {lo:.2f}", "lat": round(la, 2), "lon": round(lo, 2), "nombre": "",
                      "pixeles": int(z.sum()), "pequena": False})
        mascaras.append(z)
    eb = np.clip(np.digitize(np.nan_to_num(elev), bins) - 1, 0, len(bins) - 1)
    datos = []
    for i, f in enumerate(fechas):
        c = clases[i]
        for zi, z in enumerate(mascaras):
            for li, lad in enumerate(LADERAS):
                m = z if lad == "todas" else (z & norte if lad == "norte" else z & ~norte & np.isfinite(aspecto if aspecto is not None else elev))
                n = int(m.sum())
                if n == 0:
                    continue
                nie, sin = m & (c == 2), m & (c == 1)
                nn, ns = int(nie.sum()), int(sin.sum())
                desp = nn + ns
                nub = round(100 * (n - desp) / n, 1)
                if desp < DESPEJADO_MIN:
                    datos.append([i, zi, li, None, CALIDADES.index("sin_datos" if nub < NUBES_MAX_PCT else "nubes"), None, nub, None]); continue
                hn = np.bincount(eb[nie], minlength=len(bins)); hs = np.bincount(eb[sin], minlength=len(bins))
                # error(z) = nieve bajo z + sin nieve sobre o en z
                err = np.cumsum(np.r_[0, hn])[:-1] + (ns - np.cumsum(np.r_[0, hs])[:-1])
                # solo cotas dentro del rango de alturas despejadas de la zona: si todo tiene nieve,
                # la línea queda en el punto más bajo (y no a medio camino hacia el nivel del mar)
                usados = np.flatnonzero(hn + hs)
                rango = np.arange(usados.min(), usados.max() + 2)
                rango = rango[rango < len(bins)]
                k = rango[np.flatnonzero(err[rango] == err[rango].min())]
                linea = float(bins[int(round(k.mean()))])
                nie_pct = round(100 * nn / desp, 1)
                cal = "nubes" if nub > NUBES_MAX_PCT else "ok"
                datos.append([i, zi, li, linea if cal != "nubes" else None, CALIDADES.index(cal), nie_pct, nub,
                              round(100 * float(err[rango].min()) / desp, 1)])
    out = {"anio": anio, "archivo_origen": origen, "metodo": "cota óptima sobre MOD10A1 con nubes rellenadas", "fechas": fechas,
           "zonas": zonas, "laderas": LADERAS, "calidades": CALIDADES,
           "reglas": {"nieve_min_pct": NIEVE_MIN_PCT, "error_dudoso_pct": ERROR_DUDOSO_PCT, "pixeles_min": PIXELES_MIN,
                      "umbral_ndsi": UMBRAL_NDSI, "relleno_dias": RELLENO_DIAS, "celda_grados": CELDA_GRADOS, "nubes_max_pct": NUBES_MAX_PCT},
           "columnas": ["fecha", "zona", "ladera", "linea_m", "calidad", "nieve_pct", "nube_pct", "error_pct"], "datos": datos}
    # misma revisión de calidad que el CSV de GEE
    corregidas = 0
    for d in out["datos"]:
        if d[4] == 0 and d[5] is not None and d[5] < NIEVE_MIN_PCT:
            d[3], d[4] = None, CALIDADES.index("sin_nieve"); corregidas += 1
        elif d[4] == 0 and d[7] is not None and d[7] > ERROR_DUDOSO_PCT:
            d[4] = CALIDADES.index("dudosa")
    print(f"línea de nieve: {len(zonas)} zonas ({len(fijas)} fijas, celdas de {CELDA_GRADOS}°), {len(fechas)} días; {corregidas} pasaron a sin_nieve")
    # Detalle diario de las zonas fijas: % de nieve en todo el cerro y en la cara que ve la cámara, y la cumbre.
    pct = lambda a, b: None if b == 0 else round(100.0 * a / b, 1)
    detalle = {}
    for zf, z, cara, cum in fijas:
        filas = []
        for i, f in enumerate(fechas):
            c, k = clases[i], cruda[i]
            fila = [f]
            for m in (z, cara):
                nm = int(m.sum())
                fila += [pct(int((m & (c == 2)).sum()), int((m & (c > 0)).sum())),
                         pct(int((m & (k == 2)).sum()), int((m & (k > 0)).sum())),
                         pct(int((m & (k == 0)).sum()), nm)]
            fila += [int(c[cum]), int(k[cum])]
            filas.append(fila)
        detalle[zf["id"]] = {"lat": zf["lat"], "lon": zf["lon"], "alt": zf.get("alt"), "radio_km": zf["radio_km"], "alt_min": zf["alt_min"],
                             "camara": zf.get("camara"), "pixeles": int(z.sum()), "pixeles_cara": int(cara.sum()),
                             "cols": ["fecha", "nieve_pct", "nieve_cruda_pct", "nubes_cruda_pct", "cara_nieve_pct", "cara_nieve_cruda_pct",
                                      "cara_nubes_cruda_pct", "cumbre", "cumbre_cruda"],
                             "filas": filas}
    out["detalle_fijas"] = detalle
    return out


def a_mercator(pila, perfil):
    crs, transform, width, height, bounds, _ = perfil
    tr, W, H = calculate_default_transform(crs, "EPSG:3857", width, height, *bounds)
    destino = np.full((pila.shape[0], H, W), 255, np.uint8)
    for i in range(pila.shape[0]):
        reproject(pila[i], destino[i], src_transform=transform, src_crs=crs, dst_transform=tr,
                  dst_crs="EPSG:3857", resampling=Resampling.nearest, src_nodata=None, dst_nodata=255)
    destino[:, destino[0] == 255] = 0
    return destino, tr, W, H


def empaquetar(pila):
    plano = pila.reshape(pila.shape[0], -1)
    pad = (-plano.shape[1]) % 4
    if pad:
        plano = np.pad(plano, ((0, 0), (0, pad)))
    q = plano.reshape(plano.shape[0], -1, 4)
    return zlib.compress((q[..., 0] | (q[..., 1] << 2) | (q[..., 2] << 4) | (q[..., 3] << 6)).astype(np.uint8).tobytes(), 9)


def estadisticas(fechas, cruda, gee, km2):
    n_tot = cruda.shape[1] * cruda.shape[2]
    ultimo = np.zeros(cruda.shape[1:], np.uint8)
    stats = []
    for i, f in enumerate(fechas):
        b = cruda[i]
        desp = b > 0
        ultimo[desp] = b[desp]
        nie, sin, nub = int((b == 2).sum()), int((b == 1).sum()), int((b == 0).sum())
        s = {"f": f, "nieve_km2": round(nie * km2, 1), "sin_nieve_km2": round(sin * km2, 1),
             "nubes_pct": round(100 * nub / n_tot, 1),
             "nieve_estimada_km2": round(int((ultimo == 2).sum()) * km2, 1),
             "nieve_sobre_despejado_pct": round(100 * nie / (nie + sin), 1) if nie + sin else None}
        if gee is not None:
            g = gee[i]
            s["nieve_gee_km2"] = round(int((g == 2).sum()) * km2, 1)
            s["nubes_gee_pct"] = round(100 * int((g == 0).sum()) / n_tot, 1)
        stats.append(s)
    return stats


def preparar_linea(ruta, anio):
    """CSV de GEE: fecha, zona, ladera, linea_nieve_m, calidad, nieve_pct, nube_pct, nube_cruda_pct, error_pct, pixeles."""
    filas = list(csv.DictReader(open(ruta, encoding="utf-8-sig")))
    num = lambda v: float(v) if v not in (None, "", "nan", "NaN") else None
    zonas, idx_zona, fechas, idx_fecha = [], {}, [], {}
    LADERAS, CALIDADES = ["todas", "norte", "sur"], ["ok", "dudosa", "nubes", "sin_nieve", "sin_datos"]
    datos, corregidas = [], 0
    for r in filas:
        z = r["zona"].strip()
        if z not in idx_zona:
            m = re.search(r"(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)", z)
            idx_zona[z] = len(zonas)
            zonas.append({"id": z, "lat": float(m.group(1)) if m else None, "lon": float(m.group(2)) if m else None,
                          "nombre": r.get("nombre") or r.get("zona_nombre") or "", "pixeles": num(r.get("pixeles"))})
        f = r["fecha"][:10]
        if f not in idx_fecha:
            idx_fecha[f] = len(fechas); fechas.append(f)
        linea, cal = num(r.get("linea_nieve_m")), (r.get("calidad") or "sin_datos").strip()
        nie, nub, err = num(r.get("nieve_pct")), num(r.get("nube_pct")), num(r.get("error_pct"))
        if cal == "ok" and nie is not None and nie < NIEVE_MIN_PCT:
            cal, linea = "sin_nieve", None; corregidas += 1
        elif cal == "ok" and err is not None and err > ERROR_DUDOSO_PCT:
            cal = "dudosa"
        if cal not in CALIDADES:
            CALIDADES.append(cal)
        datos.append([idx_fecha[f], idx_zona[z], LADERAS.index(r["ladera"]) if r["ladera"] in LADERAS else 0,
                      linea, CALIDADES.index(cal), nie, nub, err])
    for z in zonas:
        z["pequena"] = bool(z["pixeles"] is not None and z["pixeles"] < PIXELES_MIN)
    out = {"anio": anio, "archivo_origen": os.path.basename(ruta), "fechas": fechas, "zonas": zonas,
           "laderas": LADERAS, "calidades": CALIDADES,
           "reglas": {"nieve_min_pct": NIEVE_MIN_PCT, "error_dudoso_pct": ERROR_DUDOSO_PCT, "pixeles_min": PIXELES_MIN},
           "columnas": ["fecha", "zona", "ladera", "linea_m", "calidad", "nieve_pct", "nube_pct", "error_pct"], "datos": datos}
    print(f"línea de nieve: {len(zonas)} zonas, {len(fechas)} días; {corregidas} valores 'ok' con menos de "
          f"{NIEVE_MIN_PCT} % de nieve pasaron a sin_nieve")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada", help="carpeta con nieve_dia_*.tif o un GeoTIFF con una banda por día")
    ap.add_argument("--linea", help="CSV de línea de nieve (por defecto, linea_nieve_*.csv de la carpeta)")
    ap.add_argument("--anio", type=int, help="año (por defecto, el de la primera fecha)")
    ap.add_argument("--salida", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "datos"))
    args = ap.parse_args()

    linea_modis, relleno = None, "gee"
    if os.path.isdir(args.entrada) and glob.glob(os.path.join(args.entrada, "MODIS_*.tif")):
        fechas, cruda, gee, perfil, elev, aspecto = leer_modis(args.entrada)
        relleno = "temporal"
        linea_modis = linea_desde_modis(fechas, gee, cruda, perfil, elev, aspecto, args.anio or int(fechas[0][:4]),
                                        os.path.basename(os.path.normpath(args.entrada)))
    elif os.path.isdir(args.entrada):
        fechas, cruda, gee, perfil = leer_carpeta(args.entrada)
        if not args.linea:
            csvs = sorted(glob.glob(os.path.join(args.entrada, "linea_nieve_*.csv")))
            args.linea = csvs[0] if csvs else None
    else:
        fechas, cruda, gee, perfil = leer_tif(args.entrada)
    anio = args.anio or int(fechas[0][:4])
    crs, _, _, _, _, res = perfil
    km2 = abs(res[0] * res[1]) / 1e6 if crs and crs.is_projected else 0.25

    os.makedirs(args.salida, exist_ok=True)
    base = os.path.join(args.salida, f"nieve_{anio}")
    m_cruda, tr, W, H = a_mercator(cruda, perfil)
    b_cruda = empaquetar(m_cruda)
    b_gee = empaquetar(a_mercator(gee, perfil)[0]) if gee is not None else None
    oeste, norte = tr.c, tr.f
    este, sur = oeste + tr.a * W, norte + tr.e * H
    lon_o, lat_s, lon_e, lat_n = transform_bounds("EPSG:3857", "EPSG:4326", oeste, sur, este, norte)
    meta = {
        "anio": anio, "fuente": "MODIS (Google Earth Engine)" if relleno == "gee" else f"MODIS MOD10A1 (NDSI_Snow_Cover >= {UMBRAL_NDSI})",
        "relleno_metodo": relleno, "relleno_dias": RELLENO_DIAS if relleno == "temporal" else None, "archivo_origen": os.path.basename(os.path.normpath(args.entrada)),
        "clases": {"0": "nubes o sin dato", "1": "sin nieve", "2": "nieve"}, "relleno_gee": gee is not None,
        "W": W, "H": H, "crs": "EPSG:3857", "mercator": [oeste, sur, este, norte],
        "latlon": [lon_o, lat_s, lon_e, lat_n], "km2_px_origen": km2,
        "fechas": fechas, "stats": estadisticas(fechas, cruda, gee, km2),
    }
    linea = linea_modis or (preparar_linea(args.linea, anio) if args.linea else None)
    datos = {"meta": meta, "cruda": base64.b64encode(b_cruda).decode(),
             "gee": base64.b64encode(b_gee).decode() if b_gee else None, "linea": linea}
    with open(base + ".js", "w", encoding="utf-8") as fh:
        fh.write(f"/* Nieve MODIS {anio}: generado por herramientas/preparar_nieve.py */\n")
        fh.write("window.NIEVE_ANIO=window.NIEVE_ANIO||{};\n")
        fh.write(f"window.NIEVE_ANIO[{anio}]=" + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"{len(fechas)} días de {fechas[0]} a {fechas[-1]}, grilla {W} x {H}" + (", con nubes rellenadas" if gee is not None else ""))
    print(f"listo: {base}.js ({os.path.getsize(base + '.js') / 1e6:.1f} MB)")
    # años disponibles: todos los nieve_AAAA.js de la carpeta
    anios = sorted(int(m.group(1)) for f in os.listdir(args.salida) for m in [re.fullmatch(r"nieve_(\d{4})\.js", f)] if m)
    # conserva los años que ya estaban en el índice aunque su archivo no esté en esta carpeta
    ruta_ind = os.path.join(args.salida, "nieve_indice.js")
    if os.path.exists(ruta_ind):
        previo = re.search(r"\[(.*?)\]", open(ruta_ind, encoding="utf-8").read())
        if previo and previo.group(1).strip():
            anios = sorted(set(anios) | {int(x) for x in previo.group(1).split(",") if x.strip()})
    with open(os.path.join(args.salida, "nieve_indice.js"), "w", encoding="utf-8") as fh:
        fh.write(f"window.NIEVE_INDICE={json.dumps(anios)};\n")
    print(f"datos/nieve_indice.js: {anios}")


if __name__ == "__main__":
    main()
