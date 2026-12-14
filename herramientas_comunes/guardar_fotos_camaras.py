"""Guarda una foto diaria de cada cámara en vivo listada en fotos_camaras.json.

Uso: python guardar_fotos_camaras.py CARPETA_SALIDA
Escribe CARPETA_SALIDA/AAAA/MM/AAAA-MM-DD_<id>.jpg (ancho máximo 1280 px) y agrega una fila por cámara a
CARPETA_SALIDA/registro.csv (fecha, hora, id, estado, método, bytes). Si la foto del día ya existe, no la repite.

Métodos, en orden:
- YouTube: un cuadro de la transmisión con yt-dlp y ffmpeg; si falla, la miniatura en vivo de YouTube
  (maxresdefault_live.jpg o hqdefault_live.jpg), que se actualiza cada pocos minutos.
- ipcamlive: el estado de la transmisión (getcamerastreamstate.php) da el servidor y el id; de ahí la
  imagen fija snapshot.jpg.
Las imágenes son de cada centro de esquí; se guardan solo para investigación.

Reglas (agregadas el 10 de diciembre de 2026, porque GitHub atrasaba las tareas hasta la noche):
- Solo se captura entre HORA_INICIO y HORA_FIN (hora de Chile); fuera de ese rango el script no hace nada.
- Si la imagen es idéntica a la última guardada de esa cámara (transmisión detenida o miniatura sin
  actualizar), no se guarda y se registra como "repetida"; la próxima pasada del día lo vuelve a intentar.
"""
import csv, datetime as dt, hashlib, io, json, shutil, subprocess, sys, tempfile, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

AQUI = Path(__file__).resolve().parent
UA = {'User-Agent': 'Mozilla/5.0 (proyecto de investigación UDD, monitor de nieve)'}
ANCHO_MAX = 1280
HORA_INICIO, HORA_FIN = 10, 18  # captura solo con luz de día, hora de Chile


def bajar(url, timeout=40):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read()


def es_jpg(b):
    return b[:3] == b'\xff\xd8\xff' and len(b) > 5000


def youtube(vid):
    if shutil.which('yt-dlp') and shutil.which('ffmpeg'):
        try:
            url = subprocess.run(['yt-dlp', '-g', '-f', 'best[height<=1080]/best', f'https://www.youtube.com/watch?v={vid}'],
                                 capture_output=True, text=True, timeout=90).stdout.strip().splitlines()
            if url:
                with tempfile.TemporaryDirectory() as tmp:
                    out = Path(tmp) / 'f.jpg'
                    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', url[0], '-frames:v', '1', '-q:v', '3', str(out)],
                                   timeout=90, check=True)
                    b = out.read_bytes()
                    if es_jpg(b):
                        return b, 'cuadro_transmision'
        except Exception as e:
            print(f'  yt-dlp/ffmpeg falló para {vid}: {e}')
    for nombre in ('maxresdefault_live.jpg', 'hqdefault_live.jpg'):
        try:
            b = bajar(f'https://i.ytimg.com/vi/{vid}/{nombre}')
            if es_jpg(b):
                return b, 'miniatura_' + nombre.split('.')[0]
        except Exception as e:
            print(f'  miniatura {nombre} falló para {vid}: {e}')
    return None, 'sin_imagen'


def ipcamlive(alias):
    try:
        estado = json.loads(bajar(f'https://ipcamlive.com/player/getcamerastreamstate.php?alias={alias}'))
        d = estado.get('details', estado)
        base, sid = d.get('address'), d.get('streamid')
        if base and sid:
            b = bajar(f'{base.rstrip("/")}/streams/{sid}/snapshot.jpg')
            if es_jpg(b):
                return b, 'snapshot_ipcamlive'
    except Exception as e:
        print(f'  ipcamlive falló para {alias}: {e}')
    return None, 'sin_imagen'


def achicar(b):
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(b)).convert('RGB')
        if im.width > ANCHO_MAX:
            im = im.resize((ANCHO_MAX, round(im.height * ANCHO_MAX / im.width)))
        out = io.BytesIO(); im.save(out, 'JPEG', quality=82, optimize=True)
        return out.getvalue()
    except Exception:
        return b


def main(salida):
    salida = Path(salida)
    ahora = dt.datetime.now(ZoneInfo('America/Santiago'))
    fecha = ahora.strftime('%Y-%m-%d')
    if not (HORA_INICIO <= ahora.hour < HORA_FIN) and '--forzar' not in sys.argv:
        print(f'Son las {ahora:%H:%M} en Chile: fuera del horario de captura ({HORA_INICIO}:00 a {HORA_FIN}:00). No se hace nada.')
        return
    cams = [c for c in json.loads((AQUI / 'fotos_camaras.json').read_text(encoding='utf-8'))['camaras'] if c.get('activa')]
    registro = salida / 'registro.csv'
    nuevo = not registro.exists()
    salida.mkdir(parents=True, exist_ok=True)
    guardadas = 0
    with registro.open('a', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        if nuevo:
            w.writerow(['fecha', 'hora', 'id', 'centro', 'nombre', 'estado', 'metodo', 'bytes', 'md5'])
        for c in cams:
            destino = salida / fecha[:4] / fecha[5:7] / f'{fecha}_{c["id"]}.jpg'
            if destino.exists():
                print(f'{c["id"]}: ya existe la foto de hoy'); continue
            print(f'{c["id"]} ({c["tipo"]})')
            b, metodo = youtube(c['fuente']) if c['tipo'] == 'youtube' else ipcamlive(c['fuente'])
            previas = sorted(salida.glob(f'*/*/*_{c["id"]}.jpg'))
            if b and previas and hashlib.md5(achicar(b)).hexdigest() == hashlib.md5(previas[-1].read_bytes()).hexdigest():
                print(f'  igual a la última foto guardada ({previas[-1].name}): no se guarda')
                w.writerow([fecha, ahora.strftime('%H:%M'), c['id'], c['centro'], c['nombre'], 'repetida', metodo, len(b), ''])
                continue
            if b:
                b = achicar(b)
                destino.parent.mkdir(parents=True, exist_ok=True)
                destino.write_bytes(b); guardadas += 1
            w.writerow([fecha, ahora.strftime('%H:%M'), c['id'], c['centro'], c['nombre'], 'ok' if b else 'error', metodo,
                        len(b) if b else 0, hashlib.md5(b).hexdigest() if b else ''])
    print(f'Fotos nuevas: {guardadas} de {len(cams)}')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(args[0] if args else 'fotos_camaras')
