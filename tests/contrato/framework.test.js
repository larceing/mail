// Lo que añade el framework: salud, sesión, /api/v1, errores, permisos revisados, registro de
// cambios y migrar una base de antes sin perder nada.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const dobles = require('./dobles');
const { carpetaNueva, arrancar, cliente } = require('./motor');

const APP = path.join(__dirname, '../..');
const base = (datos, hacer) => {
  const bd = new DatabaseSync(path.join(datos, 'mail.db'));
  try { return hacer(bd); } finally { bd.close(); }
};
const con = async (datos, entorno, hacer) => {
  const h = await arrancar(APP, datos, entorno);
  try { await hacer(h); } finally { await h.parar(); }
  return h.salida.join('');
};

test('salud, sesión, API con versión, errores y registro de cambios', async () => {
  const datos = carpetaNueva();
  const salida = await con(datos, {}, async h => {
    const c = cliente(h.url);
    assert.deepStrictEqual((await c('GET', '/api/health')).datos, {
      ok: true, version: 'sha-prueba', entorno: 'local', auth: 'local', base_de_datos: 'bien', esquema: 2, sistemas: { resend: 'sin_configurar' }
    });
    assert.deepStrictEqual((await cliente(h.url, { 'x-forwarded-prefix': '/mail' })('GET', '/api/sesion')).datos, {
      app: 'Hermes', version: 'sha-prueba', entorno: 'local', portada: '/', auth: 'local', usuario: { usuario: 'local', rol: 'admin' }
    });
    const api = (await c('GET', '/api/v1/openapi.json')).datos;
    assert.deepStrictEqual(Object.keys(api.paths).sort(), [
      '/admin/envios', '/admin/envios/{id}', '/admin/llaves', '/admin/llaves/{id}', '/admin/probar', '/admin/recursos', '/admin/recursos/{nombre}',
      '/admin/salir', '/admin/vista', '/admin/yo', '/enviar', '/vista'
    ]);
    const { llave } = (await c('POST', '/api/v1/admin/llaves', { app: 'soporte' })).datos;
    const correo = { asunto: 'x', mensaje: 'y' };
    const vista = (await c('POST', '/api/v1/vista', correo, { Authorization: 'Bearer ' + llave })).datos;
    assert.deepStrictEqual(vista, (await c('POST', '/api/vista', correo, { Authorization: 'Bearer ' + llave })).datos);

    const e = await c('POST', '/api/admin/llaves', { app: '!' });
    assert.deepStrictEqual([e.estado, Object.keys(e.datos), e.datos.clave], [400, ['ok', 'error', 'clave', 'peticion'], 'app_no_valida']);
    assert.strictEqual((await c('POST', '/api/admin/llaves', { app: 'x' }, { 'sec-fetch-site': 'cross-site' })).estado, 403);
    assert.strictEqual((await c('GET', '/r/%')).estado, 400);
    // Un permiso de la pantalla no abre lo de las apps, ni al revés.
    assert.strictEqual((await c('POST', '/api/enviar', correo)).estado, 401);
    assert.ok(!salidaTiene(h, llave));
  });
  assert.ok(salida.includes('"via":"api:soporte"'));
  const hechos = base(datos, bd => bd.prepare('SELECT usuario, accion, estado FROM auditoria ORDER BY id').all().map(f => ({ ...f })));
  assert.deepStrictEqual(hechos, [{ usuario: 'local', accion: 'POST /llaves', estado: 200 }, { usuario: 'local', accion: 'POST /llaves', estado: 400 }]);
});
const salidaTiene = (h, x) => h.salida.join('').includes(x);

test('una base de las primeras se migra sin perder llaves ni envíos', async () => {
  const datos = carpetaNueva();
  const llave = 'ml_' + 'a'.repeat(32);
  base(datos, bd => {
    bd.exec(`CREATE TABLE llave (id INTEGER PRIMARY KEY, app TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, remitente TEXT NOT NULL DEFAULT '', creada TEXT NOT NULL, usada TEXT, revocada TEXT);
      CREATE TABLE envio (id INTEGER PRIMARY KEY, app TEXT NOT NULL, para TEXT NOT NULL, asunto TEXT NOT NULL, estado TEXT NOT NULL, motivo TEXT NOT NULL DEFAULT '', resend_id TEXT NOT NULL DEFAULT '', html TEXT NOT NULL, creado TEXT NOT NULL);
      CREATE TABLE sesion (token_hash TEXT PRIMARY KEY, usuario TEXT NOT NULL, caduca TEXT NOT NULL);
      INSERT INTO envio (app, para, asunto, estado, html, creado) VALUES ('soporte', 'ana@example.test', 'De antes', 'enviado', '<p>x</p>', '2026-11-10T10:00:00.000Z');`);
    bd.prepare('INSERT INTO llave (app, hash, creada) VALUES (?, ?, ?)').run('soporte', crypto.createHash('sha256').update(llave).digest('hex'), '2026-11-10T10:00:00.000Z');
  });
  for (let vez = 0; vez < 2; vez++) {
    await con(datos, {}, async h => {
      const c = cliente(h.url);
      const [e] = (await c('GET', '/api/admin/envios')).datos;
      assert.deepStrictEqual([e.asunto, (await c('GET', '/api/admin/envios/1')).datos.adjuntos], ['De antes', '']);
      assert.strictEqual((await c('POST', '/api/vista', { asunto: 'x', mensaje: 'y' }, { Authorization: 'Bearer ' + llave })).estado, 200);
    });
  }
});

test('con Keycloak, el permiso se vuelve a mirar cada 15 minutos', async () => {
  const datos = carpetaNueva();
  const keycloak = await dobles.keycloak();
  const entorno = { NODE_ENV: 'production', AUTH_MODO: 'sso', KEYCLOAK_ISSUER: keycloak.url, KEYCLOAK_CLIENT_ID: 'mail', KEYCLOAK_CLIENT_SECRET: 'x', KEYCLOAK_GRUPO_APP: 'DEV/Mail' };
  try {
    await con(datos, entorno, async h => {
      const nadie = cliente(h.url);
      const s = (await nadie('GET', '/api/sesion')).datos;
      assert.deepStrictEqual([s.usuario, s.auth, s.entorno], [null, 'sso', 'dev']);
      assert.strictEqual((await nadie('GET', '/api/v1/openapi.json')).estado, 401);
      const entrar = async () => {
        const c = cliente(h.url);
        const estado = new URL((await c('GET', '/login')).destino).searchParams.get('state');
        await c('GET', '/sso?code=it&state=' + estado);
        return c;
      };
      const toca = () => base(datos, bd => bd.prepare('UPDATE sesion SET revisada = ?').run(new Date(Date.now() - 16 * 60000).toISOString()));
      dobles.ESTADO.refresco = 'bien';
      let it = await entrar();
      assert.ok(!base(datos, bd => bd.prepare('SELECT refresco FROM sesion').get()).refresco.includes('refresco'));
      for (const [estado, espera] of [['bien', 200], ['caido', 200], ['sin grupo', 401]]) {
        dobles.ESTADO.refresco = estado;
        toca();
        assert.strictEqual((await it('GET', '/api/admin/yo')).estado, espera, estado);
      }
      dobles.ESTADO.refresco = 'bien';
      it = await entrar();
      dobles.ESTADO.refresco = 'no';
      toca();
      assert.strictEqual((await it('GET', '/api/admin/yo')).estado, 401);
    });
  } finally { keycloak.cerrar(); }
});

test('sin lo necesario para Keycloak no arranca', async () => {
  await assert.rejects(arrancar(APP, carpetaNueva(), { AUTH_MODO: 'sso' }), /KEYCLOAK_ISSUER, KEYCLOAK_CLIENT_ID/);
});
