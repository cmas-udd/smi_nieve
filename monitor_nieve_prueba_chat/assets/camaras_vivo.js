/* Cámaras en vivo de los centros de esquí de la cuenca alta del Mapocho (versión de prueba).
   Son transmisiones públicas de YouTube de cada centro; aquí solo se insertan. No hay archivo histórico:
   para 2025 habría que pedirles las imágenes guardadas. Se cargan solo al hacer clic, para no abrir
   todas las transmisiones a la vez. */
(function(){
  const N = window.NIEVE;
  const CAMS = [
    {centro:'La Parva', nom:'Mirador de Fabres', yt:'6VuSjlG3qnE', fuente:'https://www.youtube.com/watch?v=6VuSjlG3qnE'},
    {centro:'El Colorado', nom:'Parador Pista', yt:'FWidaf7LWPY', fuente:'https://www.elcolorado.cl/live-cam/'},
    {centro:'El Colorado', nom:'Mirador Cima', yt:'9aFWhm5XRJo', fuente:'https://www.elcolorado.cl/live-cam/'},
    {centro:'Valle Nevado', nom:'Mirador', yt:'BQrd_T39oGM', fuente:'https://www.vallenevado.com/es/camaras/'},
    {centro:'Valle Nevado', nom:'La Góndola', yt:'nFhaQUonFJE', fuente:'https://www.vallenevado.com/es/camaras/'},
    {centro:'Valle Nevado', nom:'Hotel Puerta del Sol', yt:'tmS73xQ4zVc', fuente:'https://www.vallenevado.com/es/camaras/'},
    {centro:'Valle Nevado', nom:'Terraza La Fourchette', yt:'tWNxInShxZI', fuente:'https://www.vallenevado.com/es/camaras/'},
    {centro:'Valle Nevado', nom:'Bajo Zero', yt:'7oMMz6hvjyw', fuente:'https://www.vallenevado.com/es/camaras/'},
    {centro:'Portillo', nom:'Laguna del Inca', ipcam:'laguna', fuente:'https://www.skiportillo.com/en/webcams'}
  ];
  const sec = document.createElement('section');
  sec.className = 'cuerpo'; sec.id = 'camarasVivo'; sec.setAttribute('aria-label', 'Cámaras en vivo');
  sec.innerHTML = `
    <h2>Cámaras en vivo de centros de esquí</h2>
    <p class="muted small">Transmisiones públicas de La Parva, El Colorado y Valle Nevado (Farellones, cuenca alta del Mapocho) y de Portillo (cuenca del Aconcagua), para mirar la nieve ahora y compararla con el pronóstico por altura. Haz clic en una cámara para cargarla. Las imágenes son de cada centro de esquí. Una foto diaria de cada una se guarda en la rama fotos-camaras del repositorio (ver BITACORA.md).</p>
    <div class="cv-grilla">${CAMS.map((c,i)=>`
      <figure class="cv" data-i="${i}">
        <button type="button" class="cv-ver" aria-label="Ver ${N.esc(c.centro+', '+c.nom)} en vivo">${c.yt ? `<img loading="lazy" alt="" src="https://img.youtube.com/vi/${c.yt}/hqdefault.jpg">` : ''}<span>Ver en vivo</span></button>
        <figcaption><b>${N.esc(c.centro)}</b> · ${N.esc(c.nom)} · <a href="${c.fuente}" target="_blank" rel="noopener">fuente</a></figcaption>
      </figure>`).join('')}</div>`;
  const css = document.createElement('style');
  css.textContent = `
  .cv-grilla{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-top:8px}
  .cv{margin:0}
  .cv-ver,.cv iframe{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:8px;overflow:hidden;position:relative;padding:0;cursor:pointer;background:#1B2530}
  .cv-ver img{width:100%;height:100%;object-fit:cover;opacity:.85}
  .cv-ver span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.65);color:#fff;padding:6px 12px;border-radius:16px;font-size:.85rem}
  .cv figcaption{font-size:.82rem;margin-top:4px}`;
  document.head.appendChild(css);
  const ancla = document.getElementById('pronAltura') || document.querySelector('main.cuerpo');
  ancla ? ancla.after(sec) : document.body.appendChild(sec);
  sec.addEventListener('click', e=>{
    const b = e.target.closest('.cv-ver'); if (!b) return;
    const c = CAMS[+b.closest('.cv').dataset.i];
    const f = document.createElement('iframe');
    f.src = c.yt ? `https://www.youtube-nocookie.com/embed/${c.yt}?autoplay=1&mute=1` : `https://g3.ipcamlive.com/player/player.php?alias=${c.ipcam}&autoplay=1`;
    f.title = `${c.centro}, ${c.nom}, en vivo`; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    b.replaceWith(f);
  });
})();
