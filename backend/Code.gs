/** Copa Sabana - servicio de votos (Google Apps Script). Zona horaria: America/Bogota */
var OWNER = 'CORREO_DEL_DUENO';
var CUARTOS = [['C1','chuleta','brosty'],['C2','pastor','crispy'],['C3','albondigas','pernil'],['C4','naranja','espaguetis']];
var SEMIS = [['S1','C1','C2'],['S2','C3','C4']];
var FINAL = [['F1','S1','S2']];
var ORDEN = ['cuartos','semis','final'];
var ETIQ = {cuartos:'Cuartos de final',semis:'Semifinales',final:'La gran final'};
var NOMBRES = {chuleta:'Chuleta valluna',brosty:'Pollo brosty',pastor:'Cerdo al pastor',crispy:'Cerdo crispy BBQ',albondigas:'Albóndigas',pernil:'Pernil de pollo criollo',naranja:'Pollo a la naranja',espaguetis:'Espaguetis'};

/* ---------- instalación (se corre una sola vez) ---------- */
function instalar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var v = ss.getSheetByName('Votos') || ss.insertSheet('Votos');
  if (v.getLastRow() === 0) v.appendRow(['fecha','ronda','duelo','plato','votante','llave']);
  var r = ss.getSheetByName('Respuestas') || ss.insertSheet('Respuestas');
  if (r.getLastRow() === 0) r.appendRow(['fecha','votante','tipo','valor']);
  var c = ss.getSheetByName('Rondas') || ss.insertSheet('Rondas');
  if (c.getLastRow() === 0) {
    c.appendRow(['ronda','inicio','fin']);
    c.appendRow(['cuartos','2026-12-09','2026-12-11']);
    c.appendRow(['semis','2026-12-14','2026-12-16']);
    c.appendRow(['final','2026-12-17','2026-12-19']);
    c.getRange('B2:C4').setNumberFormat('@');
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('revisarCierres').timeBased().everyHours(1).create();
  Logger.log('Listo. Hoja: ' + ss.getUrl());
}

/* ---------- utilidades ---------- */
function hoy_() { return Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd'); }
function hoja_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function fechaTxt_(x) { return (x instanceof Date) ? Utilities.formatDate(x, 'America/Bogota', 'yyyy-MM-dd') : String(x).slice(0, 10); }
function rondas_() {
  var vals = hoja_('Rondas').getDataRange().getValues(), o = {};
  for (var i = 1; i < vals.length; i++) if (vals[i][0]) o[vals[i][0]] = {inicio: fechaTxt_(vals[i][1]), fin: fechaTxt_(vals[i][2])};
  return o;
}
function conteos_() {
  var vals = hoja_('Votos').getDataRange().getValues(), cnt = {}, votantes = {};
  for (var i = 1; i < vals.length; i++) {
    var d = vals[i][2], p = vals[i][3];
    cnt[d] = cnt[d] || {}; cnt[d][p] = (cnt[d][p] || 0) + 1;
    votantes[vals[i][1]] = votantes[vals[i][1]] || {}; votantes[vals[i][1]][vals[i][4]] = 1;
  }
  return {cnt: cnt, votantes: votantes};
}
function ganador_(id, a, b, cnt) {
  var x = (cnt[id] || {})[a] || 0, y = (cnt[id] || {})[b] || 0;
  return x >= y ? a : b;
}
/* arma los duelos de una ronda (resolviendo quién avanzó) */
function duelos_(ronda, cnt) {
  var duelos = [];
  if (ronda === 'cuartos') { CUARTOS.forEach(function (d) { duelos.push({id: d[0], a: d[1], b: d[2]}); }); }
  else {
    var previos = (ronda === 'semis') ? CUARTOS : SEMIS, lista = (ronda === 'semis') ? SEMIS : FINAL, mapa = {};
    var prevDuelos = (ronda === 'semis') ? duelos_('cuartos', cnt) : duelos_('semis', cnt);
    prevDuelos.forEach(function (d) { mapa[d.id] = ganador_(d.id, d.a, d.b, cnt); });
    lista.forEach(function (d) { duelos.push({id: d[0], a: mapa[d[1]], b: mapa[d[2]]}); });
  }
  duelos.forEach(function (d) { d.va = (cnt[d.id] || {})[d.a] || 0; d.vb = (cnt[d.id] || {})[d.b] || 0; });
  return duelos;
}

/* ---------- estado público ---------- */
function estado_() {
  var h = hoy_(), R = rondas_(), c = conteos_(), actual = null, ultimaCerrada = null;
  ORDEN.forEach(function (n) {
    if (!R[n]) return;
    if (h >= R[n].inicio && h <= R[n].fin) actual = n;
    else if (h > R[n].fin) ultimaCerrada = n;
  });
  var nv = function (n) { return Object.keys(c.votantes[n] || {}).length; };
  if (actual) return {ok: true, open: true, round: actual, ends: R[actual].fin, voters: nv(actual), duels: duelos_(actual, c.cnt)};
  if (ultimaCerrada) {
    var d = duelos_(ultimaCerrada, c.cnt), res = {ok: true, open: false, round: ultimaCerrada, voters: nv(ultimaCerrada), duels: d};
    if (ultimaCerrada === 'final') res.champion = ganador_(d[0].id, d[0].a, d[0].b, c.cnt);
    return res;
  }
  return {ok: true, open: false, round: 'pronto', starts: R[ORDEN[0]] ? R[ORDEN[0]].inicio : '', duels: []};
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  var cache = CacheService.getScriptCache(), k = 'estado', hit = cache.get(k);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var s = JSON.stringify(estado_());
  cache.put(k, s, 10);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- recibir votos y respuestas ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = JSON.parse(e.postData.contents), ahora = new Date();
    if (!p.voter || String(p.voter).length > 40) return json_({ok: false});
    if (p.action === 'vote') {
      var st = estado_();
      if (!st.open || st.round !== p.round) return json_({ok: false, reason: 'cerrada'});
      var d = st.duels.filter(function (x) { return x.id === p.duel; })[0];
      if (!d || (p.pick !== d.a && p.pick !== d.b)) return json_({ok: false});
      var llave = p.voter + '|' + p.duel, sh = hoja_('Votos');
      if (sh.getLastRow() > 1 && sh.getRange(2, 6, sh.getLastRow() - 1, 1).createTextFinder(llave).matchEntireCell(true).findNext()) return json_({ok: true, dup: true});
      sh.appendRow([ahora, p.round, p.duel, p.pick, p.voter, llave]);
      CacheService.getScriptCache().remove('estado');
      return json_({ok: true});
    }
    if (p.action === 'freq' && ['todos','3-4','1-2','casi-nunca'].indexOf(p.freq) > -1) { hoja_('Respuestas').appendRow([ahora, p.voter, 'frecuencia', p.freq]); return json_({ok: true}); }
    if (p.action === 'sug' && p.text) { hoja_('Respuestas').appendRow([ahora, p.voter, 'sugerencia', String(p.text).slice(0, 120)]); return json_({ok: true}); }
    return json_({ok: false});
  } catch (err) { return json_({ok: false, error: String(err)}); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}

/* ---------- correos automáticos al cerrar cada ronda ---------- */
function revisarCierres() {
  var h = hoy_(), R = rondas_(), props = PropertiesService.getScriptProperties(), c = conteos_();
  ORDEN.forEach(function (n) {
    if (!R[n] || h <= R[n].fin || props.getProperty('enviado_' + n)) return;
    var d = duelos_(n, c.cnt), voters = Object.keys(c.votantes[n] || {}).length;
    var cuerpo = ETIQ[n] + ' cerró el ' + R[n].fin + '. Votantes: ' + voters + '\n\n';
    d.forEach(function (x) {
      var t = x.va + x.vb, pa = t ? Math.round(x.va * 100 / t) : 0;
      cuerpo += x.id + ': ' + NOMBRES[x.a] + ' ' + x.va + ' (' + pa + '%)  vs  ' + NOMBRES[x.b] + ' ' + x.vb + ' (' + (t ? 100 - pa : 0) + '%)  -> pasa/gana: ' + NOMBRES[ganador_(x.id, x.a, x.b, c.cnt)] + '\n';
    });
    var asunto = 'Copa Sabana: resultados de ' + ETIQ[n];
    if (n === 'final') {
      var campeon = ganador_(d[0].id, d[0].a, d[0].b, c.cnt);
      asunto = 'Copa Sabana: campeón ' + NOMBRES[campeon];
      cuerpo += '\nCAMPEON: ' + NOMBRES[campeon] + '\n';
      var rs = hoja_('Respuestas').getDataRange().getValues(), fr = {}, sug = [];
      for (var i = 1; i < rs.length; i++) { if (rs[i][2] === 'frecuencia') fr[rs[i][3]] = (fr[rs[i][3]] || 0) + 1; else if (rs[i][2] === 'sugerencia') sug.push(rs[i][3]); }
      cuerpo += '\nFrecuencia con la que almuerzan en el autoservicio:\n';
      ['todos','3-4','1-2','casi-nunca'].forEach(function (k) { cuerpo += '  ' + k + ': ' + (fr[k] || 0) + '\n'; });
      cuerpo += '\nSugerencias (' + sug.length + '):\n' + (sug.length ? sug.map(function (s) { return ' - ' + s; }).join('\n') : ' (ninguna)') + '\n';
    } else {
      var sig = (n === 'cuartos') ? 'semis' : 'final', dd = duelos_(sig, c.cnt);
      cuerpo += '\nAvanzan a ' + ETIQ[sig] + ' (abre el ' + (R[sig] ? R[sig].inicio : 'por definir') + '):\n';
      dd.forEach(function (x) { cuerpo += ' - ' + NOMBRES[x.a] + ' vs ' + NOMBRES[x.b] + '\n'; });
    }
    cuerpo += '\nDetalle completo en la hoja "Copa Sabana - Votos".';
    MailApp.sendEmail(OWNER, asunto, cuerpo);
    props.setProperty('enviado_' + n, '1');
  });
}
