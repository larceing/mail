// Arranca una versión de Hermes con datos vacíos y los dobles, y normaliza lo que cambia en cada
// pasada (fechas, puertos y llaves al azar).
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const puertoLibre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = /** @type {any} */ (s.address()).port; s.close(() => r(p)); }); });
const carpetaNueva = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-'));

async function arrancar(carpeta, datos, entorno = {}) {
  const puerto = await puertoLibre();
  const limpio = Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(PATH|HOME|LANG|NODE_V8_COVERAGE)$/.test(k)));
  const salida = [];
  const hijo = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], {
    cwd: path.resolve(carpeta),
    env: { ...limpio, TZ: 'Europe/Madrid', PORT: String(puerto), APP_VERSION: 'sha-prueba', MAIL_DATOS: datos, MAIL_REMITENTE: 'Casa Demo <avisos@example.test>', ...entorno }
  });
  hijo.stdout.on('data', d => salida.push(String(d)));
  hijo.stderr.on('data', d => salida.push(String(d)));
  const url = 'http://127.0.0.1:' + puerto;
  for (let i = 0; ; i++) {
    const r = await fetch(url + '/version/').catch(() => null);
    if (r && r.ok) break;
    if (hijo.exitCode !== null || i > 100) throw new Error('Hermes no arranca:\n' + salida.join(''));
    await new Promise(r2 => setTimeout(r2, 100));
  }
  const fin = new Promise(r => hijo.once('exit', r));
  return { url, salida, parar: () => { hijo.kill(); return fin; } };
}

// Cliente con su cookie, como un navegador.
function cliente(url, inicial = {}) {
  let galleta = '';
  return async (metodo, ruta, cuerpo, cabeceras = {}) => {
    const r = await fetch(url + ruta, {
      method: metodo, redirect: 'manual',
      headers: { ...(galleta ? { cookie: galleta } : {}), ...(cuerpo !== undefined ? { 'content-type': 'application/json' } : {}), ...inicial, ...cabeceras },
      body: cuerpo !== undefined ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) : undefined
    });
    const cookies = r.headers.getSetCookie();
    for (const c of cookies) {
      const [par] = c.split(';');
      const resto = galleta.split('; ').filter(x => x && !x.startsWith(par.split('=')[0] + '='));
      galleta = [...resto, ...(par.endsWith('=') ? [] : [par])].join('; ');
    }
    const bytes = Buffer.from(await r.arrayBuffer());
    const tipo = r.headers.get('content-type') || '';
    let datos = /^image\//.test(tipo) ? 'bytes:' + bytes.length : bytes.toString();
    try { datos = JSON.parse(datos); } catch (e) { /* no es JSON */ }
    return { estado: r.status, tipo, destino: r.headers.get('location') || '', cache: r.headers.get('cache-control') || '', cookies, datos };
  };
}

function normalizador(direcciones) {
  const deTexto = s => {
    let t = s;
    for (const [nombre, url] of Object.entries(direcciones)) {
      for (const [a, b] of [[url, nombre], [url.replace('http://', ''), nombre + ' sin http']]) t = t.split(a).join('<' + b + '>').split(encodeURIComponent(a)).join('<' + b + '>');
    }
    return t
      .replace(/ml_[A-Za-z0-9_-]{32}/g, '<llave>')
      .replace(/(mail_sesion|mail_sso)=[A-Za-z0-9_-]{40,}/g, '$1=<azar>').replace(/\b[a-f0-9]{48}\b/g, '<azar>')
      .replace(/Expires=[^;]+/g, 'Expires=<fecha>')
      .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, '<ahora>');
  };
  const pasar = v => {
    if (typeof v === 'string') return deTexto(v);
    if (Array.isArray(v)) return v.map(pasar);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pasar(x)]));
    return v;
  };
  return pasar;
}

// Lo que queda guardado. Solo las columnas de siempre: las nuevas no las mira nadie más.
const COLUMNAS = {
  llave: 'id, app, remitente, creada, usada, revocada, length(hash) AS hash',
  envio: 'id, app, para, asunto, estado, motivo, resend_id, html, adjuntos, creado',
  sesion: 'usuario, caduca, length(token_hash) AS token_hash'
};
function volcado(datos) {
  const { DatabaseSync } = require('node:sqlite');
  const bd = new DatabaseSync(path.join(datos, 'mail.db'));
  try {
    return Object.fromEntries(Object.entries(COLUMNAS).map(([t, c]) => [t, bd.prepare('SELECT ' + c + ' FROM ' + t + ' ORDER BY rowid').all().map(f => ({ ...f }))]));
  } finally { bd.close(); }
}

module.exports = { carpetaNueva, arrancar, cliente, normalizador, volcado };
