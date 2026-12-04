/* Chat con IA sobre los datos que se están viendo (versión de prueba).
   Cada página define window.CONTEXTO_CHAT = async () => ({titulo, texto, imagenes:[{url, nota}]}).
   La clave de API es de quien usa la página: se guarda solo en su navegador (la misma que usa
   "Comentar con IA" en Predicción) y las preguntas van directo de su navegador a Anthropic,
   así que los créditos se descuentan de su cuenta. El sitio no tiene servidor ni ve la clave. */
(function(){
  const N = window.NIEVE, C = N.CONFIG;
  const MODELOS = [
    [C.IA_MODELO || 'claude-haiku-5-5', 'Haiku (rápido y económico)'],
    ['claude-sonnet-5-5', 'Sonnet (más detallado)'],
    ['claude-opus-5-5', 'Opus (el más capaz, más caro)']
  ].filter((m,i,a)=>a.findIndex(x=>x[0]===m[0])===i);
  const SISTEMA = `Eres el asistente de una plataforma de investigación sobre lluvia sobre nieve en los Andes centrales de Chile (Aconcagua, Mapocho, Maipo y Cachapoal), con una cámara fija en la Universidad del Desarrollo que mira al Cerro Provincia.
Respondes preguntas sobre los datos que la persona está viendo en la página. Esos datos vienen en <datos>, junto con una imagen del mapa tal como se ve (lo más importante: mira dónde hay nieve, nubes y cada capa) y a veces una foto de la cámara.
Reglas:
1) Usa solo lo que está en <datos>, en el mapa y en la foto. No agregues cifras, fechas ni hechos que no estén ahí, ni conocimiento general presentado como si fuera un dato de la página.
2) Si la pregunta no se puede responder con esos datos, dilo en una frase y explica qué dato haría falta o qué fecha o capa conviene mirar en la página.
3) Cita los valores con su unidad y su fuente tal como aparecen (cámara, MODIS, ERA5, catastro, DGA). Si dos fuentes no coinciden, señálalo.
4) En el mapa, describe la distribución espacial (qué cuencas o sectores tienen nieve, dónde hay nubes, cotas aproximadas si hay línea de nieve) usando la grilla de lat/lon y las etiquetas. Al describir la foto, di solo lo que se ve; si hay nubes, bruma o contraluz que impidan ver la nieve, dilo.
5) Cada pregunta indica qué está viendo la persona ([Viendo ahora: ...]). Si cambió de día, responde sobre el día nuevo y, si pide comparar, usa los bloques <datos> de las vistas anteriores y los mapas y fotos de mensajes anteriores, nombrando siempre la fecha de cada dato. La tabla de 21 días también sirve para comparar fechas cercanas.
6) Recuerda cuando corresponda que el modelo de predicción no está validado y que las observaciones de nieve de la cámara son visuales.
Estilo: español neutro o chileno, sin voseo; respuestas breves y concretas (un párrafo o una lista corta); sin negritas, sin emojis y sin guiones largos.`;

  const css = `
  .chat-btn{position:fixed;right:18px;bottom:18px;z-index:2000;background:var(--roca,#1B2530);color:#fff;border:0;border-radius:24px;padding:10px 16px;font:600 .92rem "Archivo",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  .chat-panel{position:fixed;right:18px;bottom:18px;z-index:2001;width:min(420px,calc(100vw - 36px));height:min(620px,calc(100vh - 36px));background:var(--papel,#fff);border:1px solid var(--neblina-2,#ccd);border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.25);display:none;flex-direction:column;font-size:.9rem}
  .chat-panel.on{display:flex}
  .chat-panel.en-linea{position:static;display:flex;width:auto;height:480px;margin:0;border-radius:0;border-width:1px 0 0;box-shadow:none}
  .chat-panel.en-linea [data-a=cerrar]{display:none}
  .chat-cab{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid var(--neblina,#e3e6ea)}
  .chat-cab b{font:600 .98rem "Archivo",sans-serif}
  .chat-cab button{background:none;border:0;font-size:1.3rem;cursor:pointer;color:var(--roca-2,#555)}
  .chat-conf{padding:8px 12px;border-bottom:1px solid var(--neblina,#e3e6ea);display:grid;gap:6px;font-size:.84rem}
  .chat-conf input[type=password],.chat-conf select{width:100%;font:inherit;padding:5px 7px;border:1px solid var(--neblina-2,#ccd);border-radius:6px}
  .chat-conf .fila2{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .chat-conf .nota{color:var(--roca-3,#777);font-size:.78rem;line-height:1.35}
  .chat-viendo{padding:5px 12px;font-size:.8rem;color:var(--roca-3,#777);border-bottom:1px solid var(--neblina,#e3e6ea)}
  .chat-viendo:empty{display:none}
  .chat-m.cambio{align-self:center;background:none;color:var(--roca-3,#777);font-size:.8rem;padding:2px}
  .chat-msgs{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
  .chat-m{padding:8px 10px;border-radius:10px;max-width:92%;white-space:pre-wrap;line-height:1.4}
  .chat-m.yo{align-self:flex-end;background:var(--hielo-claro,#EAF2F7)}
  .chat-m.ia{align-self:flex-start;background:#F4F5F7}
  .chat-m.err{align-self:stretch;background:#FBEAEA;color:#8A1C1C}
  .chat-m .pie{display:block;white-space:normal;margin-top:4px;font-size:.74rem;color:var(--roca-3,#777)}
  .chat-sug{display:flex;gap:6px;flex-wrap:wrap;padding:0 12px 6px}
  .chat-sug button{font:inherit;font-size:.78rem;background:#fff;border:1px solid var(--neblina-2,#ccd);border-radius:14px;padding:3px 9px;cursor:pointer}
  .chat-pie{display:flex;gap:6px;padding:8px 12px;border-top:1px solid var(--neblina,#e3e6ea)}
  .chat-pie textarea{flex:1;font:inherit;resize:none;height:44px;padding:6px 8px;border:1px solid var(--neblina-2,#ccd);border-radius:8px}
  .chat-pie button{border:0;border-radius:8px;background:var(--roca,#1B2530);color:#fff;padding:0 14px;cursor:pointer;font:600 .9rem "Archivo",sans-serif}
  .chat-pie button:disabled{opacity:.5;cursor:default}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement('button');
  btn.className = 'chat-btn'; btn.type = 'button'; btn.textContent = 'Preguntar sobre estos datos';
  const p = document.createElement('div'); p.className = 'chat-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Chat sobre los datos');
  p.innerHTML = `
    <div class="chat-cab"><b>Preguntar sobre estos datos</b><span><button type="button" data-a="conf" title="Clave y modelo" aria-label="Clave y modelo">⚙</button><button type="button" data-a="cerrar" aria-label="Cerrar">×</button></span></div>
    <div class="chat-conf">
      <label>Tu clave de API de Anthropic<input type="password" id="chatClave" autocomplete="off" placeholder="sk-ant-..."></label>
      <div class="fila2"><button type="button" class="btn" data-a="guardar">Usar clave</button><button type="button" class="btn sec" data-a="quitar">Quitar</button>
        <select id="chatModelo" aria-label="Modelo" style="flex:1;min-width:150px">${MODELOS.map(m=>`<option value="${m[0]}">${N.esc(m[1])}</option>`).join('')}</select></div>
      <div class="nota">Cada pregunta usa créditos de la cuenta dueña de esta clave. La clave queda solo en este navegador (es la misma de "Comentar con IA") y viaja directo a Anthropic; el sitio no tiene servidor y no la ve. Conviene crear una clave solo para esto, con límite de gasto, en console.anthropic.com.</div>
      <label class="fila2" style="font-size:.82rem"><input type="checkbox" id="chatFoto" checked> Enviar también la foto de la cámara del día (el mapa se envía siempre)</label>
    </div>
    <div class="chat-viendo" id="chatViendo"></div>
    <div class="chat-msgs" aria-live="polite"></div>
    <div class="chat-sug"></div>
    <div class="chat-pie"><textarea id="chatTxt" placeholder="Escribe tu pregunta sobre lo que estás viendo..."></textarea><button type="button" data-a="enviar">Enviar</button></div>`;
  // Si la página tiene un lugar para el chat (debajo del mapa), va ahí siempre abierto; si no, como botón flotante.
  const aqui = document.getElementById('chatAqui');
  if (aqui){ p.classList.add('en-linea'); aqui.appendChild(p); } else document.body.append(btn, p);
  const $ = s => p.querySelector(s), msgs = $('.chat-msgs'), conf = $('.chat-conf');
  const clave = () => N.guardado.leer('ia', '');
  $('#chatModelo').value = N.guardado.leer('chat.modelo', MODELOS[0][0]);
  if (!$('#chatModelo').value) $('#chatModelo').value = MODELOS[0][0];
  $('#chatFoto').checked = N.guardado.leer('chat.foto', true);
  if (window.CHAT_SIN_FOTO) $('#chatFoto').closest('label').style.display = 'none';
  const mostrarConf = v => { conf.style.display = v ? 'grid' : 'none'; };
  const SUG = window.SUGERENCIAS_CHAT || ['¿Qué está pasando con la nieve este día?', '¿Coinciden la cámara y MODIS?', '¿Hubo condiciones de lluvia sobre nieve?'];
  $('.chat-sug').innerHTML = SUG.map(s=>`<button type="button">${N.esc(s)}</button>`).join('');
  $('.chat-sug').addEventListener('click', e=>{ const b = e.target.closest('button'); if (b){ $('#chatTxt').value = b.textContent; enviar(); } });

  let historial = [], ocupado = false, ultimoTitulo = null;
  const vistos = [];   // datos de cada fecha o vista consultada en esta conversación, la última es la actual
  const agregar = (cls, txt) => { const d = document.createElement('div'); d.className = 'chat-m '+cls; d.textContent = txt; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  if (aqui){ mostrarConf(!clave()); agregar('ia', 'Pregúntame sobre lo que muestra la página en este momento (la fecha, la cuenca, la foto, el clima o la nieve). Respondo solo con esos datos.'); }

  btn.addEventListener('click', ()=>{ p.classList.add('on'); btn.style.display = 'none'; mostrarConf(!clave()); if (clave()) $('#chatTxt').focus(); else $('#chatClave').focus();
    if (!msgs.children.length) agregar('ia', 'Pregúntame sobre lo que muestra la página en este momento (la fecha, la cuenca, la foto, el clima o la nieve). Respondo solo con esos datos.'); });
  p.addEventListener('click', e=>{
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a==='cerrar'){ p.classList.remove('on'); btn.style.display = ''; }
    if (a.dataset.a==='conf') mostrarConf(conf.style.display==='none');
    if (a.dataset.a==='guardar'){ const v = $('#chatClave').value.trim(); if (!v) return; N.guardado.escribir('ia', v); $('#chatClave').value = ''; mostrarConf(false); agregar('ia', 'Clave guardada en este navegador. Ya puedes preguntar.'); }
    if (a.dataset.a==='quitar'){ N.guardado.escribir('ia', ''); agregar('ia', 'Clave quitada de este navegador.'); }
    if (a.dataset.a==='enviar') enviar();
  });
  $('#chatModelo').addEventListener('change', e=>N.guardado.escribir('chat.modelo', e.target.value));
  $('#chatFoto').addEventListener('change', e=>N.guardado.escribir('chat.foto', e.target.checked));
  const viendo = ()=>{ const t = window.TITULO_CHAT ? window.TITULO_CHAT() : ''; $('#chatViendo').textContent = t ? 'El chat ve: '+t+(ultimoTitulo && ultimoTitulo!==t ? ' (cambió desde la última pregunta: '+ultimoTitulo+')' : '') : ''; };
  setInterval(viendo, 800);
  $('#chatTxt').addEventListener('keydown', e=>{ if (e.key==='Enter' && !e.shiftKey){ e.preventDefault(); enviar(); } });


  /* Dibuja lo que se ve en el mapa (capas de imagen propias, líneas, polígonos y puntos con sus etiquetas) en un PNG.
     El fondo satelital no se puede copiar (viene de otro servidor), así que va un fondo oscuro con una grilla de lat/lon. */
  function capturarMapa(mapa){
    const tam = mapa.getSize(), k = Math.min(1, 1100/Math.max(tam.x, tam.y));
    const cv = document.createElement('canvas'); cv.width = Math.round(tam.x*k); cv.height = Math.round(tam.y*k);
    const g = cv.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#2B3238'; g.fillRect(0, 0, tam.x, tam.y);
    const pt = ll => mapa.latLngToContainerPoint(ll);
    const capas = []; mapa.eachLayer(l=>capas.push(l));
    for (const l of capas) if (l instanceof L.ImageOverlay && !(l instanceof L.VideoOverlay)){
      const im = l.getElement(), b = l.getBounds(); if (!im || !im.complete || !im.naturalWidth) continue;
      const a = pt(b.getNorthWest()), c = pt(b.getSouthEast());
      g.globalAlpha = +(l.options.opacity ?? 1); g.imageSmoothingEnabled = false;
      try { g.drawImage(im, a.x, a.y, c.x-a.x, c.y-a.y); } catch(e){}
      g.globalAlpha = 1;
    }
    const trazar = (anillos, cerrar) => { g.beginPath(); for (const r of anillos){ r.forEach((ll,i)=>{ const q = pt(ll); i ? g.lineTo(q.x,q.y) : g.moveTo(q.x,q.y); }); if (cerrar) g.closePath(); } };
    const plano = a => (a.length && a[0] instanceof L.LatLng) ? [a] : a.flatMap(plano);
    for (const l of capas) if (l instanceof L.Polyline){
      const o = l.options; if (o.opacity===0 && !o.fill) continue;
      const pol = l instanceof L.Polygon, an = plano(l.getLatLngs());
      trazar(an, pol);
      if (pol && o.fill !== false && o.fillOpacity){ g.globalAlpha = o.fillOpacity; g.fillStyle = o.fillColor || o.color; g.fill(); }
      g.globalAlpha = o.opacity ?? 1; g.strokeStyle = o.color || '#3388ff'; g.lineWidth = o.weight || 2; g.setLineDash(o.dashArray ? String(o.dashArray).split(/[ ,]+/).map(Number) : []);
      if (o.stroke !== false) g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
    }
    const etiquetas = [];
    for (const l of capas) if (l instanceof L.CircleMarker || l instanceof L.Marker){
      const q = pt(l.getLatLng()); if (q.x<-20 || q.y<-20 || q.x>tam.x+20 || q.y>tam.y+20) continue;
      const o = l.options, r = l instanceof L.CircleMarker && !(l instanceof L.Circle) ? (o.radius||5) : 4;
      if (l instanceof L.Circle){ trazar([], false); g.beginPath(); const e = pt(L.latLng(l.getLatLng().lat, l.getLatLng().lng + l.getRadius()/(111320*Math.cos(l.getLatLng().lat*Math.PI/180)))); g.arc(q.x, q.y, Math.abs(e.x-q.x), 0, 7); g.strokeStyle = o.color || '#fff'; g.lineWidth = 1.5; g.stroke(); continue; }
      g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fillStyle = o.fillColor || o.color || '#fff'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1; g.stroke();
      const tt = l.getTooltip && l.getTooltip(), ic = l.options.icon && l.options.icon.options, t = document.createElement('div');
      if (tt && tt.options.permanent){ t.innerHTML = tt.getContent(); etiquetas.push([q, t.textContent.trim()]); }
      else if (ic && ic.html){ t.innerHTML = ic.html; const x = t.textContent.trim(); if (x) etiquetas.push([q, x]); }
    }
    // ciudades de referencia (no son una capa del mapa, solo para ubicarse)
    for (const [n, la, lo] of [['Santiago',-33.45,-70.66],['Los Andes',-32.83,-70.6],['Rancagua',-34.17,-70.74],['San José de Maipo',-33.64,-70.35],['Farellones',-33.35,-70.31]]){
      const q = pt([la, lo]); if (q.x<0 || q.y<0 || q.x>tam.x || q.y>tam.y) continue;
      g.fillStyle = '#FFD166'; g.fillRect(q.x-3, q.y-3, 6, 6); g.font = 'italic 12px sans-serif'; g.fillText(n, q.x+5, q.y+14);
    }
    g.font = '600 13px sans-serif';
    for (const [q, t] of etiquetas){ if (!t) continue; const w = g.measureText(t).width; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(q.x+7, q.y-9, w+8, 18); g.fillStyle = '#111'; g.fillText(t, q.x+11, q.y+5); }
    // grilla de lat/lon para ubicarse
    const b = mapa.getBounds(), paso = (b.getEast()-b.getWest()) > 2 ? 0.5 : (b.getEast()-b.getWest()) > 0.6 ? 0.25 : 0.1;
    g.font = '11px sans-serif'; g.strokeStyle = 'rgba(255,255,255,.25)'; g.fillStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1;
    for (let lon = Math.ceil(b.getWest()/paso)*paso; lon < b.getEast(); lon += paso){ const q = pt([b.getCenter().lat, lon]); g.beginPath(); g.moveTo(q.x,0); g.lineTo(q.x,tam.y); g.stroke(); g.fillText(lon.toFixed(2)+'°', q.x+2, tam.y-4); }
    for (let lat = Math.ceil(b.getSouth()/paso)*paso; lat < b.getNorth(); lat += paso){ const q = pt([lat, b.getCenter().lng]); g.beginPath(); g.moveTo(0,q.y); g.lineTo(tam.x,q.y); g.stroke(); g.fillText(lat.toFixed(2)+'°', 2, q.y-2); }
    let url; try { url = cv.toDataURL('image/png'); } catch(e){ return null; }
    return {data:url.split(',')[1], media:'image/png',
      nota:`Vista actual del mapa de la página (norte arriba), de lat ${b.getSouth().toFixed(2)} a ${b.getNorth().toFixed(2)} y lon ${b.getWest().toFixed(2)} a ${b.getEast().toFixed(2)}, zoom ${mapa.getZoom()}. Fondo gris oscuro: el satélite no se incluye. Se dibujan solo las capas prendidas, con sus mismos colores; los cuadrados amarillos con nombre en cursiva son ciudades de referencia.`};
  }
  window.CAPTURAR_MAPA_CHAT = capturarMapa;

  async function aBase64(url){
    const r = await fetch(url); if (!r.ok) throw new Error('foto no disponible');
    const b = await r.blob();
    return await new Promise((ok, mal)=>{ const fr = new FileReader(); fr.onload = ()=>ok(String(fr.result).split(',')[1]); fr.onerror = mal; fr.readAsDataURL(b); });
  }
  function textoError(status, msg){
    if (status===401) return 'La clave no es válida. Revísala en el engranaje.';
    if (status===403) return 'La clave no tiene permiso para este modelo o para usar la API.';
    if (status===404) return 'Ese modelo no está disponible para esta clave. Prueba otro en el engranaje.';
    if (status===429) return 'Se alcanzó el límite de uso o de gasto de esta cuenta. Espera un momento o revisa los límites en console.anthropic.com.';
    if (status===529 || status===503) return 'El servicio está sobrecargado. Intenta de nuevo en unos segundos.';
    if (/credit|balance/i.test(msg||'')) return 'La cuenta de esta clave no tiene créditos suficientes.';
    return 'No se pudo responder ('+(msg||('HTTP '+status))+').';
  }

  async function enviar(){
    const q = $('#chatTxt').value.trim(); if (!q || ocupado) return;
    if (!clave()){ mostrarConf(true); agregar('err', 'Primero ingresa tu clave de API de Anthropic.'); return; }
    ocupado = true; $('[data-a=enviar]').disabled = true; $('#chatTxt').value = '';
    const tNuevo = window.TITULO_CHAT ? window.TITULO_CHAT() : null; if (tNuevo && ultimoTitulo && tNuevo !== ultimoTitulo) agregar('cambio', 'Ahora viendo: '+tNuevo);
    agregar('yo', q);
    const caja = agregar('ia', '...');
    try {
      const ctx = window.CONTEXTO_CHAT ? await window.CONTEXTO_CHAT() : {titulo:document.title, texto:document.querySelector('main')?.innerText || '', imagenes:[]};
      const contenido = [];
      for (const im of (ctx.imagenes||[])){
        if (im.tipo==='foto' && !$('#chatFoto').checked) continue;
        try { contenido.push({type:'image', source:{type:'base64', media_type:im.media||'image/jpeg', data: im.data || await aBase64(im.url)}}); contenido.push({type:'text', text:(im.tipo==='mapa'?'Imagen anterior, mapa: ':'Imagen anterior, foto: ')+(im.nota||'')}); } catch(e){}
      }
      // Si la persona cambió de día (o de vista) desde la pregunta anterior, se avisa en el chat y al modelo.
      let aviso = '';
      if (ultimoTitulo && ultimoTitulo !== ctx.titulo){ aviso = `[Cambio de vista: antes "${ultimoTitulo}", ahora "${ctx.titulo}". Los datos de las vistas anteriores siguen disponibles en <datos> para comparar.]\n`; }
      ultimoTitulo = ctx.titulo;
      const ya = vistos.findIndex(v=>v.titulo===ctx.titulo); if (ya>=0) vistos.splice(ya, 1);
      vistos.push({titulo:ctx.titulo, texto:ctx.texto}); if (vistos.length > 4) vistos.shift();
      contenido.push({type:'text', text:`${aviso}[Viendo ahora: ${ctx.titulo}]\n${q}`});
      // Historial: se mantienen las imágenes de las últimas 3 preguntas (mapas y fotos de esos días) para poder comparar.
      const previos = historial.slice(-12).map((m, i, a)=>{
        if (m.role!=='user' || !Array.isArray(m.content)) return m;
        const usuariosDespues = a.slice(i+1).filter(x=>x.role==='user').length;
        return usuariosDespues < 2 ? m : {role:'user', content:m.content.filter(c=>c.type==='text')};
      });
      const mensajes = previos.concat([{role:'user', content:contenido}]);
      const bloquesDatos = vistos.map((v, i)=>({type:'text', text:`<datos página="${v.titulo}" ${i===vistos.length-1 ? 'actual="sí"' : 'actual="no, vista anterior de esta conversación"'}>\n${v.texto}\n</datos>`}));
      bloquesDatos[bloquesDatos.length-1].cache_control = {type:'ephemeral'};
      const r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST',
        headers:{'content-type':'application/json', 'x-api-key':clave(), 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'},
        body: JSON.stringify({model:$('#chatModelo').value, max_tokens:8000, stream:true,
          system:[{type:'text', text:SISTEMA}].concat(bloquesDatos),
          messages:mensajes})});
      if (!r.ok){ let m = ''; try { const j = await r.json(); m = j.error && j.error.message; } catch(e){} throw Object.assign(new Error(textoError(r.status, m)), {amable:true}); }
      const lector = r.body.getReader(), dec = new TextDecoder(); let buf = '', txt = '', uso = {};
      caja.textContent = '';
      for (;;){
        const {value, done} = await lector.read(); if (done) break;
        buf += dec.decode(value, {stream:true});
        let i; while ((i = buf.indexOf('\n\n')) >= 0){
          const bloque = buf.slice(0, i); buf = buf.slice(i+2);
          const linea = bloque.split('\n').find(l=>l.startsWith('data:')); if (!linea) continue;
          let ev; try { ev = JSON.parse(linea.slice(5)); } catch(e){ continue; }
          if (ev.type==='content_block_start' && ev.content_block && ev.content_block.type==='thinking' && !txt) caja.textContent = 'Pensando...';
          if (ev.type==='message_delta' && ev.delta && ev.delta.stop_reason) uso.fin = ev.delta.stop_reason;
          if (ev.type==='content_block_delta' && ev.delta && ev.delta.type==='text_delta'){ txt += ev.delta.text; caja.textContent = txt; msgs.scrollTop = msgs.scrollHeight; }
          if (ev.type==='message_start' && ev.message && ev.message.usage) Object.assign(uso, ev.message.usage);
          if (ev.type==='message_delta' && ev.usage) Object.assign(uso, ev.usage);
          if (ev.type==='error') throw Object.assign(new Error(textoError(0, ev.error && ev.error.message)), {amable:true});
        }
      }
      if (!txt) throw Object.assign(new Error(uso.fin==='max_tokens' ? 'El modelo se quedó sin espacio antes de responder. Intenta de nuevo o con una pregunta más acotada.' : 'El modelo no devolvió texto. Intenta de nuevo.'), {amable:true});
      if (uso.fin==='max_tokens') txt += ' [respuesta cortada por largo]';
      caja.textContent = txt;
      const pie = document.createElement('span'); pie.className = 'pie';
      const ent = (uso.input_tokens||0) + (uso.cache_read_input_tokens||0) + (uso.cache_creation_input_tokens||0);
      pie.textContent = `${$('#chatModelo').selectedOptions[0].textContent.split(' (')[0]} · ${N.num(ent)} tokens de entrada, ${N.num(uso.output_tokens||0)} de salida · datos de: ${ctx.titulo}`;
      caja.appendChild(pie);
      historial.push({role:'user', content:contenido}, {role:'assistant', content:txt || '(sin texto)'});
    } catch(e){
      caja.className = 'chat-m err'; caja.textContent = e.amable ? e.message : 'No se pudo conectar con Anthropic ('+e.message+').';
    } finally { ocupado = false; $('[data-a=enviar]').disabled = false; }
  }
})();
