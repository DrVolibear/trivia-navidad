// Conexión por internet: MQTT sobre WebSocket con varios servidores públicos a la vez.
// Todo viaja cifrado (AES-GCM) con una llave que sale del código de la sala.
(() => {
  const SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const T = new TextEncoder(), D = new TextDecoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  const cadena = s => { const b = T.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function paquete(tipo, ...partes) {
    const cuerpo = partes.flatMap(p => [...p]); let n = cuerpo.length; const largo = [];
    do { let b = n % 128; n = n >> 7; if (n) b |= 128; largo.push(b); } while (n);
    return new Uint8Array([tipo, ...largo, ...cuerpo]);
  }

  async function abrir({ codigo, soy, alMensaje, alCambio = () => {} }) {
    const raiz = 'trv/' + hex(await crypto.subtle.digest('SHA-256', T.encode('sala:' + codigo))).slice(0, 24);
    const base = await crypto.subtle.importKey('raw', T.encode(codigo), 'PBKDF2', false, ['deriveKey']);
    const llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: T.encode('trivia-navidad'), iterations: 60000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const vistos = new Set(), lineas = SERVIDORES.map(url => ({ url, ws: null, lista: false, espera: 1000, timer: 0 }));
    let cerrada = false, arriba = false;
    const cambio = () => { const a = lineas.some(l => l.lista); if (a !== arriba) { arriba = a; alCambio(a); } };

    async function llega(datos) {
      const iv = datos.slice(0, 12), k = hex(iv); if (vistos.has(k)) return; vistos.add(k); // el mismo mensaje llega por varios servidores
      if (vistos.size > 3000) vistos.delete(vistos.values().next().value);
      try { alMensaje(JSON.parse(D.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, llave, datos.slice(12))))); } catch { /* mensaje ajeno o dañado */ }
    }
    function conectar(l) {
      if (cerrada) return; clearTimeout(l.timer);
      let ws; try { ws = new WebSocket(l.url, 'mqtt'); } catch { return; }
      l.ws = ws; ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0), vivo;
      const plazo = setTimeout(() => ws.close(), 8000);
      ws.onopen = () => ws.send(paquete(0x10, cadena('MQTT'), [4, 2, 0, 40], cadena('trv' + azar(9))));
      ws.onmessage = e => {
        const n = new Uint8Array(buf.length + e.data.byteLength); n.set(buf); n.set(new Uint8Array(e.data), buf.length); buf = n;
        for (;;) {
          if (buf.length < 2) return; let largo = 0, i = 1, m = 1, b;
          do { if (i >= buf.length) return; b = buf[i++]; largo += (b & 127) * m; m *= 128; } while (b & 128);
          if (largo > 100000) return ws.close();
          if (buf.length < i + largo) return;
          const tipo = buf[0] >> 4, c = buf.slice(i, i + largo); buf = buf.slice(i + largo);
          if (tipo === 2) { if (c[1]) return ws.close(); ws.send(paquete(0x82, [0, 1], cadena(raiz + '/' + soy), [0])); vivo = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xc0, 0])), 20000); }
          else if (tipo === 9) { clearTimeout(plazo); if (c[2] === 128) return ws.close(); l.lista = true; l.espera = 1000; cambio(); }
          else if (tipo === 3) llega(c.slice(2 + (c[0] << 8 | c[1])));
        }
      };
      ws.onclose = () => { clearTimeout(plazo); clearInterval(vivo); if (l.ws !== ws) return; l.lista = false; cambio(); if (!cerrada) { l.timer = setTimeout(() => conectar(l), l.espera); l.espera = Math.min(l.espera * 2, 15000); } };
    }
    lineas.forEach(conectar);
    const despertar = () => { if (document.visibilityState === 'visible') lineas.forEach(l => { if (!l.ws || l.ws.readyState > 1) { l.espera = 1000; conectar(l); } }); };
    document.addEventListener('visibilitychange', despertar); addEventListener('online', despertar);

    return {
      get lista() { return arriba; },
      async enviar(a, obj) {
        const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, T.encode(JSON.stringify(obj))));
        const p = paquete(0x30, cadena(raiz + '/' + a), iv, c); lineas.forEach(l => { if (l.lista && l.ws.readyState === 1) l.ws.send(p); });
      },
      cerrar() { cerrada = true; lineas.forEach(l => { clearTimeout(l.timer); l.ws && l.ws.close(); }); }
    };
  }

  // Lado del teléfono (o de una segunda pantalla): pide cosas al anfitrión y recibe su estado.
  async function unirse({ codigo, id, alEstado, alAviso = () => {}, alFuera = () => {}, alVivo = () => {} }) {
    const pend = new Map(); let e = 0, s = 0, oido = Date.now(), timer;
    const red = await abrir({
      codigo, soy: id, alMensaje(m) {
        oido = Date.now(); alVivo(true);
        if (m.r) { const f = pend.get(m.r); if (f) { pend.delete(m.r); f(m); } }
        else if (m.estado) { if (m.e < e || (m.e === e && m.s <= s)) return; e = m.e; s = m.s; alEstado(m.estado); }
        else if (m.aviso) alAviso(m.aviso, m.d);
        else if (m.fuera) alFuera();
      }
    });
    const yo = {
      pedir(ruta, d = {}) {
        const r = azar(8), msg = { r, de: id, ruta, d };
        return new Promise((ok, mal) => {
          let n = 0; const va = () => { if (!pend.has(r)) return; if (n++ > 8) { pend.delete(r); return mal(new Error('sin respuesta')); } if (red.lista) red.enviar('a', msg); setTimeout(va, n < 3 ? 700 : 1500); };
          pend.set(r, ok); va();
        });
      },
      latir(ruta) { clearInterval(timer); s = 0; const l = () => { if (red.lista) red.enviar('a', { de: id, late: ruta, e, s }); if (Date.now() - oido > 13000) alVivo(false); }; l(); timer = setInterval(l, 4000); yo.ya = l; },
      ya() {}, parar() { clearInterval(timer); }, adios() { if (red.lista) red.enviar('a', { de: id, adios: 1 }); }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { oido = Date.now(); setTimeout(() => yo.ya(), 300); } });
    return yo;
  }

  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const nuevoCodigo = () => [...crypto.getRandomValues(new Uint32Array(6))].map(x => LETRAS[x % LETRAS.length]).join('');
  const limpiar = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  // Que no se apague la pantalla mientras juegan.
  let candado; const despierta = async () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') candado = await navigator.wakeLock.request('screen'); } catch { /* sin permiso */ } };
  document.addEventListener('pointerdown', despierta, { once: true }); document.addEventListener('visibilitychange', () => candado && despierta());
  window.Red = { abrir, unirse, azar, nuevoCodigo, limpiar };
})();
