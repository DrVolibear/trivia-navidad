// El juego completo corre en la pantalla grande. Generado a partir de la versión local (servidor.js).
(() => {
  let BANCO = null, codigo = '', base = '';
  const banco = () => BANCO;
  // Sin videos no salen las preguntas que dependen de YouTube; las que solo lo usan de adorno muestran sus emojis.
  const usables = q => conf.videos ? q.preguntas : q.preguntas.filter(p => !(p.m && p.m.cancion));
  const mezclar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

const RONDA = 12, MEZCLA = 15; // preguntas por partida: rápidas, para ir variando de tema
const conf = { equipos: false, sorpresas: true, videos: true, nombres: ['Los de antes', 'Los de ahora'] };
const salidas = new Set(); // preguntas ya usadas hoy: si repiten tema, salen nuevas
let mazo = []; // retos barajados: no se repiten hasta que salgan todos
const jugadores = new Map(); // id -> {id, nombre, avatar, gorro, color, equipo, puntos, racha, aciertos, con}
const espejos = new Map(); // segundas pantallas en otra casa: id -> {id, con}
let j = nuevo(), reloj = null;
function nuevo() { return { fase: 'sala', quiz: null, preguntas: [], i: -1, resp: new Map(), inicio: 0, limite: 0, retos: new Set(), reto: null }; }

const ranking = () => [...jugadores.values()].sort((a, b) => b.puntos - a.puntos)
  .map((p, k) => ({ nombre: p.nombre, avatar: p.avatar, gorro: p.gorro, color: p.color, equipo: p.equipo, puntos: p.puntos, racha: p.racha, aciertos: p.aciertos || 0, gano: p.gano || 0, lugar: k + 1, id: p.id }));
// Puntaje de equipo = promedio, para que sea justo aunque un equipo tenga más gente.
const equipos = () => [0, 1].map(k => { const g = [...jugadores.values()].filter(p => p.equipo === k); return { k, nombre: conf.nombres[k], n: g.length, puntos: g.length ? Math.round(g.reduce((a, p) => a + p.puntos, 0) / g.length) : 0 }; });
const equipoChico = () => { const [a, b] = equipos(); return a.n <= b.n ? 0 : 1; };
const personaje = p => ({ nombre: p.nombre, avatar: p.avatar, gorro: p.gorro, color: p.color });

function vistaPantalla() {
  const p = j.preguntas[j.i], fin = ['resultado', 'ranking', 'reto', 'podio', 'final'].includes(j.fase);
  const conteo = p ? p.ops.map((_, k) => [...j.resp.values()].filter(r => r.op === k).length) : [];
  return {
    fase: j.fase, url: base + '#' + codigo, codigo, quiz: j.quiz, i: j.i, total: j.preguntas.length,
    quizzes: j.fase === 'sala' ? banco().quizzes.map(q => ({ id: q.id, nombre: q.nombre, emoji: q.emoji, n: Math.min(RONDA, usables(q).length), banco: usables(q).length })) : undefined,
    conf, equipos: conf.equipos ? equipos() : undefined, reto: j.reto && { ...j.reto, para: personaje(j.reto.pl), pl: undefined },
    jugadores: ranking().map(({ id, ...r }) => r),
    pregunta: p && { q: p.q, m: p.m, ops: p.ops, doble: p.doble, r: fin ? p.r : undefined, v: fin ? p.v : undefined, ok: fin ? p.ok : undefined },
    respondieron: j.resp.size, conteo: fin ? conteo : undefined,
    quedan: j.fase === 'abierta' ? Math.max(0, j.limite - Date.now()) : 0, dura: p ? p.t * 1000 : 0
  };
}
function vistaJugador(pl) {
  const p = j.preguntas[j.i], r = j.resp.get(pl.id), rk = ranking(), yo = rk.find(x => x.id === pl.id);
  const v = { fase: j.fase, ...personaje(pl), equipo: pl.equipo, equipos: conf.equipos ? equipos() : undefined, aciertos: pl.aciertos || 0, puntos: pl.puntos, racha: pl.racha, lugar: yo.lugar, de: rk.length, i: j.i, total: j.preguntas.length };
  if (p) v.doble = p.doble;
  if (j.fase === 'reto') v.reto = { yo: j.reto.pl === pl, nombre: j.reto.pl.nombre, texto: j.reto.texto };
  if (p && j.fase === 'abierta') Object.assign(v, { q: p.q, ops: p.ops, elegida: r ? r.op : null });
  if (p && j.fase === 'resultado') Object.assign(v, { bien: !!(r && r.bien), respondio: !!r, gano: pl.gano || 0, correcta: p.ops[p.ok] });
  return v;
}
const epoca = Date.now();
let red = null, pinta = () => {}, reacciona = () => {};
function manda(p, vista) { const t = JSON.stringify(vista); if (t !== p.txt) { p.txt = t; p.sec = (p.sec || 0) + 1; p.vista = vista; if (red) red.enviar(p.id, { e: epoca, s: p.sec, estado: vista }); } }
function avisar() {
  const v = vistaPantalla(); pinta(JSON.parse(JSON.stringify(v)));
  espejos.forEach(p => p.con && manda(p, v)); jugadores.forEach(p => p.con && manda(p, vistaJugador(p)));
  guardar();
}

function empezar(id, cuantas, temas) {
  const b = banco();
  const prep = p => { const o = mezclar(p.a.map((t, k) => ({ t, ok: k === 0 }))); return { q: p.q, r: p.r, t: p.t || (p.m && (p.m.cancion || p.m.audio) ? 25 : 20), v: medio(p.v, b.fotos), ops: o.map(x => x.t), ok: o.findIndex(x => x.ok), m: medio(p.m, b.fotos) }; };
  let lista, quiz; const clave = p => p.q + p.a[0];
  // Primero preguntas con respuestas distintas, para que no salga dos veces lo mismo en una partida.
  const elegir = (l, n) => { l = mezclar(l).sort((x, y) => salidas.has(clave(x)) - salidas.has(clave(y))); const ya = new Set(), a = [], z = []; for (const p of l) (ya.has(p.a[0]) ? z : (ya.add(p.a[0]), a)).push(p); const e = [...a, ...z].slice(0, n); if (l.every(p => salidas.has(clave(p)) || e.includes(p))) l.forEach(p => salidas.delete(clave(p))); e.forEach(p => salidas.add(clave(p))); return mezclar(e); };
  // Mega mezcla: una pregunta de cada tema por turno, para que todos los temas escogidos salgan parejo.
  const repartir = (qs, n) => {
    const g = mezclar(qs).map(q => mezclar(usables(q)).sort((x, y) => salidas.has(clave(x)) - salidas.has(clave(y)))), ya = new Set(), e = [];
    while (e.length < n && g.some(l => l.length)) for (const l of g) { if (e.length >= n || !l.length) continue; const p = l.splice(Math.max(0, l.findIndex(p => !ya.has(p.a[0]))), 1)[0]; ya.add(p.a[0]); e.push(p); }
    e.forEach(p => salidas.add(clave(p))); qs.forEach(q => { const l = usables(q); if (l.every(p => salidas.has(clave(p)))) l.forEach(p => salidas.delete(clave(p))); });
    return mezclar(e);
  };
  if (id === 'mezcla') {
    const qs = Array.isArray(temas) && temas.length ? b.quizzes.filter(q => temas.includes(q.id)) : b.quizzes; if (!qs.length) return;
    quiz = { nombre: 'Mega mezcla', emoji: '🎁' }; lista = repartir(qs, Math.min(50, cuantas > 0 ? cuantas : MEZCLA));
  }
  else { const q = b.quizzes.find(q => q.id === id); if (!q) return; quiz = { nombre: q.nombre, emoji: q.emoji }; lista = elegir(usables(q), RONDA); }
  if (cuantas > 0) lista = lista.slice(0, cuantas);
  jugadores.forEach(p => { p.puntos = 0; p.racha = 0; p.gano = 0; p.aciertos = 0; });
  j = { ...nuevo(), quiz, preguntas: lista.map(prep) };
  if (conf.sorpresas) {
    const n = lista.length; j.preguntas[n - 1].doble = true; // la última siempre vale doble
    mezclar([...Array(n).keys()].slice(2, n - 1)).slice(0, Math.floor(n / 7)).forEach(k => { j.preguntas[k].doble = true; });
    for (let k = 4; k < n - 1; k += 5) j.retos.add(k);
  }
  siguiente();
}
const medio = (m, fotos) => !m || !m.foto ? m : m.audio ? { ...m, arte: fotos[m.foto] } : { img: fotos[m.foto] };
function sacarReto() { if (!mazo.length) mazo = mezclar(banco().retos || []); return mazo.pop(); }
function siguiente() {
  clearTimeout(reloj);
  if (j.retos.has(j.i)) { // reto sorpresa antes de seguir
    j.retos.delete(j.i);
    const libres = [...jugadores.values()].filter(p => p.con), menos = Math.min(...libres.map(p => p.nRetos || 0));
    const pl = mezclar(libres.filter(p => (p.nRetos || 0) === menos))[0], texto = pl && sacarReto();
    if (texto) { pl.nRetos = menos + 1; j.reto = { pl, texto, vale: 500 }; j.fase = 'reto'; return avisar(); }
  }
  j.reto = null;
  if (j.i + 1 >= j.preguntas.length) { j.fase = 'podio'; return avisar(); }
  j.i++; j.resp = new Map(); j.fase = 'previa'; jugadores.forEach(p => p.gano = 0); avisar();
}
function abrir() {
  if (j.fase !== 'previa') return;
  const p = j.preguntas[j.i]; j.fase = 'abierta'; j.inicio = Date.now(); j.limite = j.inicio + p.t * 1000;
  clearTimeout(reloj); reloj = setTimeout(cerrar, p.t * 1000 + 300); avisar();
}
function cerrar() {
  if (j.fase !== 'abierta') return;
  clearTimeout(reloj); j.fase = 'resultado';
  jugadores.forEach(p => {
    const r = j.resp.get(p.id);
    if (r && r.bien) { p.racha++; p.aciertos = (p.aciertos || 0) + 1; p.gano = (r.pts + Math.min(p.racha - 1, 5) * 100) * (j.preguntas[j.i].doble ? 2 : 1); p.puntos += p.gano; } else { p.racha = 0; p.gano = 0; }
  });
  avisar();
}
function responder(id, op, i) {
  const p = j.preguntas[j.i];
  if (j.fase !== 'abierta' || i !== j.i || !jugadores.has(id) || j.resp.has(id) || !Number.isInteger(op) || op < 0 || op >= p.ops.length) return;
  const f = Math.min(1, (Date.now() - j.inicio) / (p.t * 1000));
  j.resp.set(id, { op, bien: op === p.ok, pts: Math.round(1000 * (1 - f / 2)) });
  const activos = [...jugadores.values()].filter(x => x.con);
  if (activos.every(x => j.resp.has(x.id))) cerrar(); else avisar();
}


// Lo que piden los teléfonos. Nunca incluye el control de la partida.
function atender(ruta, d, id) {
  const json = (d, c = 200) => ({ ok: c === 200, d });
  if (ruta === 'entrar') {
    const nombre = String(d.nombre || '').trim().slice(0, 14), avatar = String(d.avatar || '🎅').slice(0, 8), gorro = String(d.gorro || '').slice(0, 8), color = Math.min(7, Math.max(0, Math.trunc(Number(d.color)) || 0));
    if (!nombre) return json({ error: 'Escribí tu nombre' }, 400);
    const viejo = jugadores.get(id);
    if ([...jugadores.values()].some(p => p !== viejo && p.nombre.toLowerCase() === nombre.toLowerCase())) return json({ error: 'Ese nombre ya está. Probá con otro.' }, 409);
    if (viejo) { Object.assign(viejo, { nombre, avatar, gorro, color }); avisar(); return json({ id: viejo.id }); }
    if (jugadores.size >= 60) return json({ error: 'La sala está llena' }, 409);
    jugadores.set(id, { id, nombre, avatar, gorro, color, equipo: equipoChico(), puntos: 0, racha: 0, con: Date.now() }); avisar(); return json({ id });
  }
  if (ruta === 'existe') return json({ si: jugadores.has(id) });
  if (ruta === 'responder') { responder(id, d.op, d.i); return json({ ok: 1 }); }
  if (ruta === 'equipo') { const p = jugadores.get(id); if (p && j.fase === 'sala' && [0, 1].includes(d.equipo)) { p.equipo = d.equipo; avisar(); } return json({ ok: 1 }); }
  if (ruta === 'reaccion') {
    const p = jugadores.get(id), ya = Date.now();
    if (p && ya - (p.ult || 0) > 350 && ['😂', '🎅', '🔥', '😱', '💩', '❤️'].includes(d.e)) { p.ult = ya; const x = { e: d.e, nombre: p.nombre }; reacciona(x); espejos.forEach(q => q.con && red && red.enviar(q.id, { aviso: 'reaccion', d: x })); }
    return json({ ok: 1 });
  }
  return json({ error: 'no existe' }, 404);
}
function control(accion, d = {}) {
        d = { accion, ...d };
        const a = d.accion;
        if (a === 'empezar' && j.fase === 'sala') empezar(d.quiz, Number(d.cuantas) || 0, d.temas);
        else if (a === 'abrir') abrir();
        else if (a === 'cerrar') cerrar();
        else if (a === 'saltar' && j.fase === 'previa') siguiente(); // el clip no cargó
        else if (a === 'ranking' && j.fase === 'resultado') { j.fase = 'ranking'; avisar(); }
        else if (a === 'siguiente' && ['resultado', 'ranking'].includes(j.fase)) siguiente();
        else if (a === 'reto' && j.fase === 'reto') { if (d.cumplio) j.reto.pl.puntos += j.reto.vale; siguiente(); }
        else if (a === 'otroReto' && j.fase === 'reto') { j.reto.texto = sacarReto(); avisar(); }
        else if (a === 'final' && j.fase === 'podio') { j.fase = 'final'; avisar(); }
        else if (a === 'conf' && j.fase === 'sala') {
          for (const k of ['equipos', 'sorpresas', 'videos']) if (typeof d[k] === 'boolean') conf[k] = d[k];
          if (Array.isArray(d.nombres)) conf.nombres = [0, 1].map(k => String(d.nombres[k] || '').trim().slice(0, 16) || conf.nombres[k]);
          avisar();
        }
        else if (a === 'sala') { clearTimeout(reloj); j = nuevo(); jugadores.forEach((p, k) => { if (!p.con) jugadores.delete(k); }); avisar(); }
        else if (a === 'sacar' && j.fase === 'sala') { for (const [k, p] of jugadores) if (p.nombre === d.nombre) { if (red) red.enviar(p.id, { fuera: 1 }); jugadores.delete(k); } avisar(); }
}

// Si recargan la pantalla grande, la partida sigue donde estaba.
const CAJA = 'salaTrivia';
function guardar() {
  try {
    const limpio = p => ({ ...p, con: null, vista: undefined, txt: undefined });
    sessionStorage[CAJA] = JSON.stringify({ codigo, conf, salidas: [...salidas], mazo, jugadores: [...jugadores.values()].map(limpio), j: { ...j, resp: [...j.resp], retos: [...j.retos], reto: j.reto && { ...j.reto, pl: j.reto.pl.id } } });
  } catch { /* sin espacio: se juega igual */ }
}
function recuperar() {
  try {
    const g = JSON.parse(sessionStorage[CAJA]); codigo = g.codigo; Object.assign(conf, g.conf); g.salidas.forEach(x => salidas.add(x)); mazo = g.mazo;
    g.jugadores.forEach(p => jugadores.set(p.id, p));
    j = { ...g.j, resp: new Map(g.j.resp), retos: new Set(g.j.retos), reto: g.j.reto && { ...g.j.reto, pl: jugadores.get(g.j.reto.pl) } };
    if (j.fase === 'abierta') { j.fase = 'previa'; j.resp = new Map(); } // la pregunta vuelve a empezar
    if (j.fase === 'reto' && !j.reto.pl) j.fase = 'ranking';
  } catch { codigo = ''; }
}

const hechas = new Map(), ID = /^[a-f0-9]{24}$/;
function llega(m) {
  if (!m || !ID.test(m.de)) return; const id = m.de, ya = Date.now();
  if (m.r) {
    if (!hechas.has(m.r)) { hechas.set(m.r, atender(String(m.ruta), m.d && typeof m.d === 'object' ? m.d : {}, id)); if (hechas.size > 800) hechas.delete(hechas.keys().next().value); }
    return red.enviar(id, { r: m.r, ...hechas.get(m.r) });
  }
  if (m.late === 'espejo' && !espejos.has(id) && espejos.size < 10) espejos.set(id, { id, con: null });
  const p = m.late === 'espejo' ? espejos.get(id) : jugadores.get(id);
  if (m.adios) { if (p) { p.con = null; avisar(); } return; }
  if (!m.late) return;
  if (!p) return red.enviar(id, { fuera: 1 });
  const volvio = !p.con; p.con = ya; if (volvio) avisar();
  if (p.vista && (m.e !== epoca || m.s !== p.sec)) red.enviar(id, { e: epoca, s: p.sec, estado: m.late === 'espejo' ? vistaPantalla() : p.vista }); else red.enviar(id, { vivo: 1 });
}
setInterval(() => { let c = false; for (const g of [jugadores, espejos]) g.forEach(p => { if (p.con && Date.now() - p.con > 22000) { p.con = null; c = true; } }); if (c) avisar(); }, 4000);

window.Juego = {
  control,
  async iniciar({ alPintar, alReaccion, alCambio }) {
    BANCO = await (await fetch('preguntas.json?v=2')).json(); base = new URL('./', location.href.split('#')[0]).href;
    pinta = alPintar; reacciona = alReaccion; recuperar(); if (!codigo) codigo = Red.nuevoCodigo(); avisar();
    red = await Red.abrir({ codigo, soy: 'a', alMensaje: llega, alCambio });
  }
};
})();
