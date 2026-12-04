"""
Prepara las fotos de una cámara fija (timelapse) para la vista "Datos por fecha".

Uso:
    pip install opencv-python-headless numpy pytesseract   (y tesseract instalado)

    1) Primera pasada: extrae los cuadros, lee la fecha del sello de la cámara y
       deja una planilla de observaciones para completar a mano.
         python herramientas/preparar_camara.py timelapse.mp4 --camara udd --anio 2025

       Crea datos/camaras/udd/observaciones_2025.csv con una fila por foto
       (cuadro, fecha, hora_camara). Revisa las fechas vacías o dudosas y completa:
         nieve_provincia, nieve_derecha  0 sin nieve, 1 solo la cresta,
                                         2 parte alta, 3 hasta media ladera,
                                         4 hasta el pie del cerro
         nieve_fondo                     1 si la cumbre del fondo tiene nieve
         cielo                           despejado, nubes, cubierto o bruma

    2) Segunda pasada (con la planilla completa): alinea las fotos, guarda una
       imagen por foto en datos/camaras/udd/ y escribe datos/camaras.js.
         python herramientas/preparar_camara.py timelapse.mp4 --camara udd --anio 2025

La hora del sello no se usa para nada: el reloj de la cámara puede estar
desfasado. Solo cuenta el día.
"""
import argparse, csv, json, os, re, shutil, subprocess, sys, tempfile
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SITIO = os.path.dirname(AQUI)
DATOS = os.path.join(SITIO, 'datos')

# Metadatos de cada cámara. Para agregar otra, copia el bloque.
CAMARAS = {
    'udd': {
        'nombre': 'Cámara UDD, San Carlos de Apoquindo',
        'lugar': 'Universidad del Desarrollo, Las Condes',
        'lat': -33.3916, 'lon': -70.5011,
        'mira': {'nombre': 'Cerro Provincia', 'lat': -33.4269, 'lon': -70.4344, 'alt': 2750},
        'cuenca': 'map',
        'zonas': {'provincia': 'Cerro Provincia (izquierda)', 'derecha': 'cordón de la derecha',
                  'fondo': 'cumbre del fondo, en el portezuelo'},
    }
}
NIVELES = ['sin nieve', 'solo la cresta', 'parte alta', 'hasta media ladera', 'hasta el pie del cerro']
CIELOS = ['despejado', 'nubes', 'bruma', 'cubierto']   # orden de preferencia para la foto del día
ANCHO_FOTO = 800


def extraer(video, carpeta):
    subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-q:v', '2', '-vsync', '0',
                    os.path.join(carpeta, 'f%04d.jpg')], check=True)
    return sorted(os.path.join(carpeta, f) for f in os.listdir(carpeta) if f.endswith('.jpg'))


def leer_sello(ruta, anio):
    """Lee MM-DD-AAAA HH del sello blanco de las cámaras Bushnell."""
    import pytesseract
    g = cv2.imread(ruta, cv2.IMREAD_GRAYSCALE)
    h = g.shape[0]
    abajo = g[h - 120:]
    filas = np.where(abajo.mean(1) > 170)[0]
    if not len(filas):
        return None, None
    r0, r1 = filas.min() + h - 120, filas.max() + h - 119
    cols = np.where(g[r0:r1].mean(0) > 150)[0]
    c0, c1 = cols.min(), cols.max() + 1
    rec = g[r0:r1, c0 + int((c1 - c0) * 0.62):c1]
    rec = cv2.resize(rec, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    _, b = cv2.threshold(rec, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    b = cv2.copyMakeBorder(b, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=255)
    for psm in (7, 6, 13):
        txt = pytesseract.image_to_string(b, config=f'--psm {psm} -c tessedit_char_whitelist=0123456789-:')
        d = re.sub(r'[^0-9]', '', txt)
        m = re.match(rf'(\d\d)(\d\d)({anio})(\d\d)', d)
        if m and 1 <= int(m[1]) <= 12 and 1 <= int(m[2]) <= 31:
            return f'{anio}-{m[1]}-{m[2]}', m[4] + ':00'
    return None, None


def bordes(g):
    g = cv2.GaussianBlur(g, (0, 0), 2)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1)
    e = np.sqrt(gx * gx + gy * gy); e[g < 12] = 0
    return e / (e.max() + 1e-6)


def alinear(ref, ruta):
    """Alinea una foto con la de referencia (la cámara se movió o el video recortó algunos cuadros)."""
    im = cv2.imread(ruta)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    h, w = g.shape
    g[int(h * .89):] = 0
    R, E = ref['bordes'], bordes(g)
    W = np.eye(2, 3, dtype=np.float32)
    try:
        for sc in (0.25, 0.5, 1.0):
            r = cv2.resize(R, None, fx=sc, fy=sc); e = cv2.resize(E, None, fx=sc, fy=sc)
            mk = cv2.resize(ref['mascara'], None, fx=sc, fy=sc, interpolation=cv2.INTER_NEAREST)
            Ws = W.copy(); Ws[:, 2] *= sc
            _, Ws = cv2.findTransformECC(r, e, Ws, cv2.MOTION_AFFINE,
                                         (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), mk, 5)
            W = Ws.copy(); W[:, 2] /= sc
    except cv2.error:
        W = np.eye(2, 3, dtype=np.float32)
    return cv2.warpAffine(im, W, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=(0, 0, 0))


def nivel(x):
    x = (x or '').strip()
    return int(x) if x.isdigit() else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video')
    ap.add_argument('--camara', default='udd', choices=sorted(CAMARAS))
    ap.add_argument('--anio', type=int, required=True)
    ap.add_argument('--obs', help='planilla de observaciones (por defecto datos/camaras/<camara>/observaciones_<anio>.csv)')
    a = ap.parse_args()

    destino = os.path.join(DATOS, 'camaras', a.camara)
    os.makedirs(destino, exist_ok=True)
    obs_ruta = a.obs or os.path.join(destino, f'observaciones_{a.anio}.csv')
    tmp = tempfile.mkdtemp()
    try:
        cuadros = extraer(a.video, tmp)
        print(f'{len(cuadros)} cuadros')

        if not os.path.exists(obs_ruta):
            with open(obs_ruta, 'w', newline='', encoding='utf-8') as f:
                w = csv.writer(f)
                w.writerow(['cuadro', 'fecha', 'hora_camara', 'nieve_provincia', 'nieve_derecha', 'nieve_fondo', 'cielo'])
                sin = 0
                for i, c in enumerate(cuadros, 1):
                    fe, ho = leer_sello(c, a.anio)
                    sin += fe is None
                    w.writerow([i, fe or '', ho or '', '', '', '', ''])
            print(f'Planilla creada: {obs_ruta}. Fechas sin leer: {sin}. Complétala y vuelve a correr el script.')
            return

        with open(obs_ruta, encoding='utf-8') as f:
            obs = {int(r['cuadro']): r for r in csv.DictReader(f)}
        faltan = [i for i in range(1, len(cuadros) + 1) if i not in obs or not obs[i]['fecha']]
        if faltan:
            sys.exit(f'Faltan fechas en la planilla para los cuadros {faltan[:20]}...')

        g0 = cv2.cvtColor(cv2.imread(cuadros[0]), cv2.COLOR_BGR2GRAY).astype(np.float32)
        h, w = g0.shape
        g0[int(h * .89):] = 0
        mk = np.zeros(g0.shape, np.uint8); mk[20:int(h * .78), 20:w - 20] = 255
        ref = {'bordes': bordes(g0), 'mascara': mk}

        for v in os.listdir(destino):
            if v.endswith('.jpg') and v.startswith(str(a.anio)):
                os.remove(os.path.join(destino, v))
        fotos = []
        for i, c in enumerate(cuadros, 1):
            r = obs[i]
            im = alinear(ref, c)[16:int(h * .925), 12:w - 28]    # sin el sello (hora poco confiable)
            im = cv2.resize(im, (ANCHO_FOTO, int(im.shape[0] * ANCHO_FOTO / im.shape[1])), interpolation=cv2.INTER_AREA)
            nombre = f"{r['fecha']}_{i:04d}.jpg"
            cv2.imwrite(os.path.join(destino, nombre), im, [cv2.IMWRITE_JPEG_QUALITY, 80])
            fotos.append({'d': r['fecha'], 'h': r['hora_camara'], 'img': f'datos/camaras/{a.camara}/{nombre}',
                          'p': nivel(r['nieve_provincia']), 'r': nivel(r['nieve_derecha']),
                          'fo': nivel(r['nieve_fondo']), 'c': (r['cielo'] or '').strip() or None})
            print(f'\r{i}/{len(cuadros)}', end='')
        print()

        # Valor del día: lo máximo observado en el día; foto principal: la más despejada, con más nieve.
        dias = {}
        for k, x in enumerate(fotos):
            dias.setdefault(x['d'], []).append(k)
        resumen = {}
        for d, ks in dias.items():
            fs = [fotos[k] for k in ks]
            mx = lambda c: max((x[c] for x in fs if x[c] is not None), default=None)
            orden = sorted(ks, key=lambda k: (CIELOS.index(fotos[k]['c']) if fotos[k]['c'] in CIELOS else 9,
                                              -((fotos[k]['p'] or 0) + (fotos[k]['r'] or 0))))
            resumen[d] = {'p': mx('p'), 'r': mx('r'), 'fo': mx('fo'),
                          'c': fotos[orden[0]]['c'], 'fotos': ks, 'principal': orden[0]}

        ruta_js = os.path.join(DATOS, 'camaras.js')
        todas = {}
        if os.path.exists(ruta_js):
            txt = open(ruta_js, encoding='utf-8').read()
            m = re.search(r'window\.CAMARAS\s*=\s*(\{.*\});', txt, re.S)
            if m:
                todas = json.loads(m[1])
        cam = todas.get(a.camara) or dict(CAMARAS[a.camara], id=a.camara, niveles=NIVELES, anios={})
        cam.update({k: v for k, v in CAMARAS[a.camara].items()})
        cam['niveles'] = NIVELES
        cam.setdefault('anios', {})[str(a.anio)] = {'fotos': fotos, 'dias': resumen,
                                                    'fuente': os.path.basename(a.video)}
        todas[a.camara] = cam
        with open(ruta_js, 'w', encoding='utf-8') as f:
            f.write('/* Cámaras fijas: fotos por día y observación de nieve. Sale de herramientas/preparar_camara.py. */\n')
            f.write('window.CAMARAS = ' + json.dumps(todas, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print(f'{len(fotos)} fotos en {len(resumen)} días. Escrito {ruta_js}')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
