/* Pronóstico por altura a 16 días (versión de prueba).
   Para cada lugar y modelo de Open-Meteo calcula, día por día, cuánta precipitación cae como lluvia o como nieve
   a varias alturas, con la misma regla de la plataforma: en cada hora, si la isoterma 0 °C menos 280 m
   (C.DESFASE_LINEA_NIEVE) supera la altura, esa precipitación es lluvia; si no, nieve.
   Se piden varios modelos a la vez: cuando no coinciden, el evento es dudoso. */
(function(){
  const N = window.NIEVE, C = N.CONFIG, DESFASE = C.DESFASE_LINEA_NIEVE || 280;
  const LUGARES = [
    {id:'provincia', nom:'Cerro Provincia', lat:-33.4269, lon:-70.4344,
     alturas:[[1200,'pie (1.200 m)'],[1900,'media ladera (1.900 m)'],[2750,'cumbre (2.750 m)']],
     nota:'Las alturas son las mismas de la cámara UDD.'},
    {id:'portillo', nom:'Portillo (cuenca del Aconcagua)', lat:-32.836, lon:-70.129,
     alturas:[[2550,'base (2.550 m)'],[2880,'hotel (2.880 m)'],[3310,'andarivel más alto (3.310 m)']],
     nota:'Alturas del centro de esquí. Para comparar: snow-forecast.com muestra su propio pronóstico para Portillo.', enlace:'https://www.snow-forecast.com/resorts/Portillo/16-day/mid'}
  ];
  const MODELOS = [['gfs_seamless','GFS (NOAA)'],['ecmwf_ifs025','ECMWF IFS'],['icon_seamless','ICON (DWD)']];
  const UMBRAL_MM = 1;   // bajo esto el día cuenta como seco a esa altura
  const GRADIENTE = 0.0065; // °C/m, solo si un modelo no entrega isoterma

  const sec = document.createElement('section');
  sec.className = 'cuerpo'; sec.id = 'pronAltura'; sec.setAttribute('aria-label', 'Pronóstico por altura a 16 días');
  sec.innerHTML = `
    <h2>Pronóstico por altura, 16 días</h2>
    <p class="muted small">Lluvia o nieve por día a distintas alturas según tres modelos de Open-Meteo. Regla: lluvia donde la isoterma 0 °C menos ${DESFASE} m queda sobre la altura. La última fila de cada altura cuenta cuántos modelos dan lluvia: si no coinciden, el evento es dudoso. Versión de prueba, sin validar.</p>
    <div class="fila" style="gap:8px;flex-wrap:wrap;align-items:center">
      <label class="campo">Lugar <select id="paLugar">${LUGARES.map(l=>`<option value="${l.id}">${N.esc(l.nom)}</option>`).join('')}</select></label>
      <button type="button" class="btn sec" id="paRecargar">Actualizar</button>
      <span class="small muted" id="paEstado"></span>
    </div>
    <p class="small muted" id="paNota" style="margin:6px 0"></p>
    <div class="tabla-scroll" style="max-height:none"><table class="pa-tabla" id="paTabla"></table></div>
    <p class="small" style="margin-top:6px"><span class="pa-ley pa-l">lluvia</span> <span class="pa-ley pa-m">mixta</span> <span class="pa-ley pa-n">nieve</span> <span class="pa-ley">seco o bajo ${UMBRAL_MM} mm</span> <span class="pa-ley pa-x">sin dato</span> · número: mm de agua del día; isoterma: máxima del día con precipitación (o del día si no llueve).</p>`;
  const css = document.createElement('style');
  css.textContent = `
  #pronAltura{margin-top:8px}
  .pa-tabla{border-collapse:collapse;font-size:.8rem;white-space:nowrap}
  .pa-tabla th,.pa-tabla td{border:1px solid var(--neblina,#e3e6ea);padding:3px 5px;text-align:center}
  .pa-tabla th.fila-t{text-align:left;background:#fff;position:sticky;left:0;z-index:1}
  .pa-tabla tr.modelo th{background:var(--hielo-claro,#EEF4F8);text-align:left}
  .pa-tabla td.pa-l,.pa-ley.pa-l{background:#5B9BD5;color:#fff}
  .pa-tabla td.pa-m,.pa-ley.pa-m{background:#B9A4D9}
  .pa-tabla td.pa-n,.pa-ley.pa-n{background:#F3F6F9;color:#1B2530;font-weight:600}
  .pa-tabla td.pa-x,.pa-ley.pa-x{background:repeating-linear-gradient(45deg,#eee,#eee 3px,#fff 3px,#fff 6px);color:#999}
  .pa-tabla tr.acuerdo td{font-weight:600}
  .pa-ley{display:inline-block;border:1px solid var(--neblina-2,#ccd);border-radius:4px;padding:0 6px}`;
  document.head.appendChild(css);
  const main = document.querySelector('main.cuerpo');
  (main ? main.after(sec) : document.body.appendChild(sec));
  const $ = s => sec.querySelector(s);

  const cache = {};
  async function pedir(l){
    if (cache[l.id] && Date.now() - cache[l.id].t < 30*60e3) return cache[l.id].d;
    const q = new URLSearchParams({latitude:l.lat, longitude:l.lon, hourly:'precipitation,freezing_level_height,temperature_2m',
      models:MODELOS.map(m=>m[0]).join(','), forecast_days:16, timezone:'America/Santiago'});
    const d = await N.json('https://api.open-meteo.com/v1/forecast?'+q, {timeout:45000});
    cache[l.id] = {t:Date.now(), d}; return d;
  }

  // Resumen diario por modelo: precipitación, isoterma y mm de lluvia y nieve en cada altura
  function porDia(d, l, modelo){
    const h = d.hourly, tt = h.time, pp = h['precipitation_'+modelo], h0 = h['freezing_level_height_'+modelo], t2 = h['temperature_2m_'+modelo];
    if (!pp) return null;
    const dias = {}; let estimada = false;
    tt.forEach((t, i)=>{
      const f = t.slice(0,10), x = dias[f] || (dias[f] = {pp:0, n:0, h0max:null, h0pp:null, alt:l.alturas.map(()=>({l:0, s:0}))});
      if (pp[i]==null){ return; }
      x.n++;
      let iso = h0 && h0[i]!=null ? h0[i] : null;
      if (iso==null && t2 && t2[i]!=null && d.elevation!=null){ iso = d.elevation + t2[i]/GRADIENTE; estimada = true; }
      if (iso!=null) x.h0max = Math.max(x.h0max ?? -1e9, iso);
      if (pp[i] > 0){
        x.pp += pp[i];
        if (iso!=null) x.h0pp = Math.max(x.h0pp ?? -1e9, iso);
        l.alturas.forEach(([z], k)=>{ if (iso==null) return; (iso - DESFASE > z) ? (x.alt[k].l += pp[i]) : (x.alt[k].s += pp[i]); });
      }
    });
    return {dias, estimada};
  }
  const clase = a => { if (!a) return 'pa-x'; const tot = a.l + a.s; if (tot < UMBRAL_MM) return ''; if (a.l >= UMBRAL_MM && a.s >= UMBRAL_MM) return 'pa-m'; return a.l >= a.s ? 'pa-l' : 'pa-n'; };
  const etiqueta = f => { const d = new Date(f+'T12:00:00'); return d.toLocaleDateString('es-CL', {weekday:'short', day:'numeric', month:'short'}); };

  async function pintar(){
    const l = LUGARES.find(x=>x.id===$('#paLugar').value) || LUGARES[0];
    $('#paNota').innerHTML = N.esc(l.nota) + (l.enlace ? ` <a href="${l.enlace}" target="_blank" rel="noopener">Ver snow-forecast.com</a>` : '');
    $('#paEstado').textContent = 'Cargando pronóstico...'; $('#paTabla').innerHTML = '';
    let d;
    try { d = await pedir(l); } catch(e){ $('#paEstado').textContent = 'No se pudo cargar Open-Meteo ('+e.message+').'; return; }
    const res = MODELOS.map(([id, nom])=>({id, nom, r:porDia(d, l, id)})).filter(m=>m.r);
    const fechas = [...new Set(d.hourly.time.map(t=>t.slice(0,10)))];
    const hoy = new Date().toLocaleDateString('sv-SE', {timeZone:'America/Santiago'});
    let h = `<thead><tr><th class="fila-t">${N.esc(l.nom)}</th>${fechas.map(f=>`<th${f===hoy?' style="background:#FFF4D6"':''}>${etiqueta(f)}</th>`).join('')}</tr></thead><tbody>`;
    for (const m of res){
      h += `<tr class="modelo"><th class="fila-t" colspan="${fechas.length+1}">${N.esc(m.nom)}${m.r.estimada?' · isoterma estimada desde la temperatura en algunas horas':''}</th></tr>`;
      h += `<tr><th class="fila-t">precipitación (mm)</th>${fechas.map(f=>{ const x = m.r.dias[f]; return x && x.n ? `<td>${x.pp>=0.1?N.num(x.pp,1):''}</td>` : '<td class="pa-x">·</td>'; }).join('')}</tr>`;
      h += `<tr><th class="fila-t">isoterma 0 °C (m)</th>${fechas.map(f=>{ const x = m.r.dias[f]; const v = x && (x.h0pp ?? x.h0max); return x && x.n ? `<td>${v!=null?N.num(Math.round(v/50)*50):''}</td>` : '<td class="pa-x">·</td>'; }).join('')}</tr>`;
      l.alturas.forEach(([z, nomZ], k)=>{
        h += `<tr><th class="fila-t">${N.esc(nomZ)}</th>${fechas.map(f=>{ const x = m.r.dias[f]; if (!x || !x.n) return '<td class="pa-x">·</td>'; const a = x.alt[k], c = clase(a), tot = a.l + a.s;
          const tip = `${N.num(a.l,1)} mm de lluvia, ${N.num(a.s,1)} mm como nieve`; return `<td class="${c}" title="${tip}">${tot>=UMBRAL_MM?N.num(tot,0):''}</td>`; }).join('')}</tr>`;
      });
    }
    // acuerdo entre modelos: cuántos dan lluvia (al menos UMBRAL_MM) en cada altura
    h += `<tr class="modelo"><th class="fila-t" colspan="${fechas.length+1}">Modelos que dan lluvia (de ${res.length})</th></tr>`;
    l.alturas.forEach(([z, nomZ], k)=>{
      h += `<tr class="acuerdo"><th class="fila-t">${N.esc(nomZ)}</th>${fechas.map(f=>{
        const con = res.filter(m=>m.r.dias[f] && m.r.dias[f].n), n = con.filter(m=>m.r.dias[f].alt[k].l >= UMBRAL_MM).length;
        if (!con.length) return '<td class="pa-x">·</td>';
        const bg = n===0 ? '' : n===con.length ? 'background:#5B9BD5;color:#fff' : 'background:#CFE0F1';
        return `<td style="${bg}" title="${n} de ${con.length} modelos con datos">${n ? n+'/'+con.length : ''}</td>`; }).join('')}</tr>`;
    });
    $('#paTabla').innerHTML = h + '</tbody>';
    $('#paEstado').textContent = `Actualizado ${new Date().toLocaleTimeString('es-CL', {hour:'2-digit', minute:'2-digit'})}. Fuente: Open-Meteo (CC BY 4.0).`;
    window.PRONOSTICO_ALTURA = {lugar:l, modelos:res.map(m=>({id:m.id, nom:m.nom, dias:m.r.dias})), fechas};
  }
  $('#paLugar').addEventListener('change', pintar);
  $('#paRecargar').addEventListener('click', ()=>{ delete cache[$('#paLugar').value]; pintar(); });
  pintar();
})();
