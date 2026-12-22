// Todo lo que las otras apps y la pantalla le piden a Hermes, en orden, con datos inventados.
const dobles = require('./dobles');
const { carpetaNueva, arrancar, cliente, normalizador, volcado } = require('./motor');

const GIF = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]).toString('base64');
const PDF = Buffer.from('%PDF-1.4 prueba').toString('base64');

const BLOQUES = [
  { tipo: 'titulo', texto: 'Hola <b> & "tú"' },
  { tipo: 'texto', texto: 'Uno **dos** https://example.test/a?b=1&c=2.\nOtra línea\r\n\r\n- a\n- **b**\n\n• c' },
  { tipo: 'boton', texto: 'Ver', url: 'https://example.test/x?a=1&b=2' },
  { tipo: 'video', gif: 'https://example.test/d.gif', url: 'https://example.test/v' },
  { tipo: 'video', gif: 'https://example.test/d.gif', url: 'https://example.test/v', texto: 'Mira' },
  { tipo: 'capacidades', items: [{ icono: '⚡', titulo: 'Rápido', texto: 'En **minutos**' }, { titulo: 'Seguro' }, { icono: 'https://example.test/i.png', titulo: 'Tres', texto: 'x' }] },
  { tipo: 'imagen', url: 'https://example.test/i.png', alt: 'Foto', enlace: 'https://example.test' },
  { tipo: 'imagen', url: 'http://example.test/i.png' },
  { tipo: 'tabla', titulo: 'Cobros', filas: [['Pendiente', '1.200,00 €'], ['Facturas <x>', 3]] },
  { tipo: 'tabla', filas: [['a', 'b']] },
  { tipo: 'nota', texto: 'pequeño **x**' },
  { tipo: 'separador' }
];

const MALOS = [
  {}, { asunto: 'x' }, { asunto: '  ', mensaje: 'y' }, { asunto: 'x'.repeat(251), mensaje: 'y' }, { asunto: 'x', mensaje: '' },
  { asunto: 'x', mensaje: 'y'.repeat(20001) }, { asunto: 'x', mensaje: 'y', boton: { url: 'javascript:alert(1)' } },
  { asunto: 'x', bloques: [] }, { asunto: 'x', bloques: Array(41).fill({ tipo: 'separador' }) }, { asunto: 'x', bloques: [null] },
  { asunto: 'x', bloques: [{ tipo: 'raro' }] }, { asunto: 'x', bloques: [{ tipo: 'titulo' }] },
  { asunto: 'x', bloques: [{ tipo: 'titulo', texto: 'x'.repeat(301) }] }, { asunto: 'x', bloques: [{ tipo: 'boton', url: 'https://example.test' }] },
  { asunto: 'x', bloques: [{ tipo: 'boton', texto: 'a', url: '/suelta' }] }, { asunto: 'x', bloques: [{ tipo: 'imagen', url: 'data:image/png;base64,AAA' }] },
  { asunto: 'x', bloques: [{ tipo: 'imagen', url: 'https://example.test/i.png', enlace: 'x' }] },
  { asunto: 'x', bloques: [{ tipo: 'video', gif: 'https://example.test/x.gif' }] }, { asunto: 'x', bloques: [{ tipo: 'video', url: 'https://example.test' }] },
  { asunto: 'x', bloques: [{ tipo: 'capacidades', items: [] }] }, { asunto: 'x', bloques: [{ tipo: 'capacidades', items: ['a'] }] },
  { asunto: 'x', bloques: [{ tipo: 'capacidades', items: [{ texto: 'a' }] }] },
  { asunto: 'x', bloques: [{ tipo: 'tabla' }] }, { asunto: 'x', bloques: [{ tipo: 'tabla', filas: [['a']] }] }, { asunto: 'x', bloques: [{ tipo: 'nota', texto: 'x'.repeat(2001) }] }
];

// Del error se compara lo que leen las otras apps: el mensaje y, si lo hay, el número de envío.
const respuesta = r => ({
  ...r,
  datos: r.estado >= 400 && r.datos && typeof r.datos === 'object' ? { error: r.datos.error, ...(r.datos.id ? { id: r.datos.id } : {}) } : r.datos
});

async function escenario(carpeta) {
  const pasos = [];
  const recibidos = [];
  const [resend, keycloak] = await Promise.all([dobles.resend(recibidos), dobles.keycloak()]);
  Object.assign(dobles.ESTADO, { resend: 'bien', refresco: 'bien' });
  let hermes;
  let normal;
  const con = (quien, pedir) => async (metodo, ruta, cuerpo, cabeceras) => {
    const r = await pedir(metodo, ruta, cuerpo, cabeceras);
    // La API no se guarda en caché ni antes ni ahora; solo se mira en lo público.
    if (!/^\/(r|marca)\//.test(ruta)) delete r.cache;
    const pedido = JSON.stringify(cuerpo);
    pasos.push(normal({ quien, pide: metodo + ' ' + ruta, ...(pedido ? { con: pedido.length > 400 ? pedido.slice(0, 100) + '… (' + pedido.length + ')' : pedido } : {}), ...respuesta(r) }));
    return r;
  };
  const direcciones = () => ({ hermes: hermes.url, resend: resend.url, keycloak: keycloak.url });

  try {
    // ── en local, con la pantalla abierta ──
    const datos = carpetaNueva();
    hermes = await arrancar(carpeta, datos, { RESEND_API_KEY: 're_prueba', RESEND_URL: resend.url + '/emails' });
    normal = normalizador(direcciones());
    const admin = con('pantalla', cliente(hermes.url));
    const nadie = con('nadie', cliente(hermes.url));
    await nadie('GET', '/version');
    await nadie('GET', '/version/');
    await nadie('GET', '/marca/monograma.png');
    await nadie('GET', '/no-existe');
    await nadie('GET', '/api/no-existe');
    await nadie('GET', '/login');
    await admin('GET', '/api/admin/yo');
    await con('pantalla bajo /mail', cliente(hermes.url, { 'x-forwarded-prefix': '/mail', 'x-forwarded-proto': 'https', 'x-forwarded-host': 'pro.example.test' }))('GET', '/api/admin/yo');
    await admin('GET', '/api/admin/envios');
    await admin('GET', '/api/admin/llaves');
    await admin('GET', '/api/admin/recursos');

    // Llaves.
    for (const c of [{}, { app: 'Soporte!' }, { app: '-x' }, { app: 'x'.repeat(41) }, { app: 'soporte', remitente: 'Otro <x@otro.test>' }, { app: 'soporte', remitente: 'x@example.test\r\nBcc: y' }]) await admin('POST', '/api/admin/llaves', c);
    const crear = async (app, remitente) => ({ Authorization: 'Bearer ' + (await admin('POST', '/api/admin/llaves', { app, remitente })).datos.llave });
    const soporte = await crear('soporte', 'Casa Demo · Soporte <soporte@example.test>');
    const erp = await crear('sindri');
    const propia = await crear('captacion', 'henry@example.test');
    await admin('GET', '/api/admin/llaves');

    // Sin llave o con una que no vale.
    const correo = { para: 'ana@example.test', asunto: 'x', mensaje: 'y' };
    await nadie('POST', '/api/enviar', correo);
    await nadie('POST', '/api/vista', correo);
    await nadie('POST', '/api/enviar', correo, { Authorization: 'Bearer ml_inventadainventadainventada' });
    await nadie('POST', '/api/enviar', correo, { Authorization: 'Basic x' });
    await nadie('POST', '/api/enviar', 'a=1', { ...soporte, 'content-type': 'application/x-www-form-urlencoded' });
    await nadie('POST', '/api/enviar', '{mal', soporte);
    await nadie('GET', '/api/enviar', undefined, soporte);

    // Lo que mandan las apps.
    const app = con('soporte', cliente(hermes.url, soporte));
    await app('POST', '/api/vista', { asunto: 'Todo\r\nBcc: x', bloques: BLOQUES, pie: 'Pie <propio>' });
    await app('POST', '/api/vista', correo);
    await app('POST', '/api/vista', { ...correo, boton: { url: 'https://example.test' } });
    await app('POST', '/api/enviar', { para: ['ana@example.test', 'luz@example.test'], asunto: 'Todo', responder_a: 'henry@example.test', bloques: BLOQUES });
    await app('POST', '/api/enviar', { ...correo, para: 'ana@example.test; luz@example.test, eva@example.test', boton: { texto: 'Abrir', url: 'https://example.test' } });
    await app('POST', '/api/enviar', { ...correo, adjuntos: [{ nombre: 'F-2026-0001.pdf', contenido: PDF }, { nombre: 'Año nuevo.csv', contenido: PDF.replace(/(.{8})/g, '$1\n') }] });
    for (const para of ['', [], 'mal', ['ana@example.test', 'x y@example.test'], Array(51).fill('ana@example.test')]) await app('POST', '/api/enviar', { ...correo, para });
    await app('POST', '/api/enviar', { ...correo, responder_a: 'mal' });
    await app('POST', '/api/enviar', { ...correo, html: '<p>x</p>', texto: 'x' });
    const grande = Buffer.alloc(3.5 * 1024 * 1024).toString('base64');
    for (const adjuntos of [
      {}, Array(6).fill({ nombre: 'a.pdf', contenido: PDF }), [{ nombre: 'factura', contenido: PDF }], [{ nombre: '../f.pdf', contenido: PDF }], [null],
      [{ nombre: 'virus.exe', contenido: PDF }], [{ nombre: 'f.pdf', contenido: 'no es base64!' }], ['a.pdf', 'b.pdf', 'c.pdf'].map(nombre => ({ nombre, contenido: grande }))
    ]) await con('sindri', cliente(hermes.url, erp))('POST', '/api/enviar', { ...correo, adjuntos });
    await con('sindri', cliente(hermes.url, erp))('POST', '/api/enviar', { ...correo, asunto: 'Con el remitente de siempre' });

    // Correo ya hecho.
    const hecho = con('captacion', cliente(hermes.url, propia));
    await hecho('POST', '/api/enviar', { para: 'fabrica@example.test', asunto: 'Hola\nBcc: x', html: '<p>Hola <b>tal</b></p>', texto: ' Hola tal ', responder_a: 'henry@example.test' });
    for (const c of [{ html: '<p>x</p>' }, { html: '', texto: 'x', asunto: '' }, { html: 'x'.repeat(200 * 1024 + 1), texto: 'x' }]) await hecho('POST', '/api/enviar', { ...correo, ...c });
    await hecho('POST', '/api/enviar', correo);

    // Resend falla: 502 y queda anotado con su número.
    dobles.ESTADO.resend = 'rechaza';
    await app('POST', '/api/enviar', correo);
    dobles.ESTADO.resend = 'cortado';
    await app('POST', '/api/enviar', correo);
    dobles.ESTADO.resend = 'bien';

    // Desde la pantalla.
    for (const malo of MALOS) await admin('POST', '/api/admin/vista', malo);
    await admin('POST', '/api/admin/vista', { asunto: 'Todo', bloques: BLOQUES });
    await admin('POST', '/api/admin/probar', { para: 'ana@example.test', asunto: 'Prueba', bloques: BLOQUES.slice(0, 2) });
    await admin('POST', '/api/admin/probar', { asunto: 'Prueba' });
    await admin('POST', '/api/admin/vista', 'x'.repeat(310 * 1024));
    await admin('GET', '/api/admin/envios');
    await admin('GET', '/api/admin/envios?app=sindri');
    await admin('GET', '/api/admin/envios?q=remitente');
    await admin('GET', '/api/admin/envios?q=luz&app=soporte');
    await admin('GET', '/api/admin/envios/1');
    await admin('GET', '/api/admin/envios/999');
    await admin('GET', '/api/admin/envios/x');

    // Imágenes.
    for (const [nombre, d] of [['Demo Facturación.GIF', GIF], ['falso.png', GIF], ['../../x.gif', GIF], ['logo.png', PNG], ['a.svg', GIF], ['a.gif', ''], ['', GIF], ['g.gif', Buffer.alloc(8 * 1024 * 1024 + 1).toString('base64')]]) await admin('POST', '/api/admin/recursos', { nombre, datos: d });
    const lista = (await cliente(hermes.url)('GET', '/api/admin/recursos')).datos;
    pasos.push(normal({ recursos: lista.sort((a, b) => a.nombre.localeCompare(b.nombre)) }));
    for (const n of ['demo-facturacion.gif', 'logo.png', 'no.png', '..%2Fmail.db', 'mail.db']) await nadie('GET', '/r/' + n);
    await admin('DELETE', '/api/admin/recursos/logo.png');
    await admin('DELETE', '/api/admin/recursos/mail.db');
    await nadie('GET', '/r/logo.png');

    // Llave revocada y límite por minuto.
    await admin('DELETE', '/api/admin/llaves/1');
    await admin('DELETE', '/api/admin/llaves/999');
    await app('POST', '/api/enviar', correo);
    const muchas = await crear('tareas');
    // Si el minuto cambia a mitad, el contador vuelve a empezar: se espera a uno con sitio.
    if (Date.now() % 60000 > 50000) await new Promise(r => setTimeout(r, 60500 - (Date.now() % 60000)));
    const pedir = cliente(hermes.url, muchas);
    for (let i = 0; i < 30; i++) await pedir('POST', '/api/vista', correo);
    await con('tareas, la 31', pedir)('POST', '/api/vista', correo);
    await admin('GET', '/api/admin/llaves');
    await admin('POST', '/api/admin/salir', {});
    await hermes.parar();
    pasos.push(normal({ guardado: volcado(datos) }), normal({ resend: recibidos.splice(0) }));

    // ── sin clave de Resend y con otra marca ──
    hermes = await arrancar(carpeta, datos, {
      MAIL_HTML_PROPIO: 'otra', MARCA_NOMBRE: 'Taller Demo', MARCA_LEMA: 'Lema & demo', MARCA_DIRECCION: '', MARCA_WEB: 'https://taller.example.test/',
      MARCA_CORREO: '', MARCA_INICIALES: 'TDXY', MARCA_LOGO_URL: 'https://example.test/l.png', MARCA_PIE: 'Pie de la marca'
    });
    normal = normalizador(direcciones());
    await con('sin clave', cliente(hermes.url))('GET', '/api/admin/yo');
    await con('sin clave', cliente(hermes.url, erp))('POST', '/api/enviar', correo);
    await con('sin clave', cliente(hermes.url, propia))('POST', '/api/enviar', { ...correo, html: 'x', texto: 'x' });
    await con('sin clave', cliente(hermes.url))('POST', '/api/admin/vista', correo);
    await hermes.parar();

    // ── en producción, con Keycloak ──
    const SSO = {
      NODE_ENV: 'production', AUTH_MODO: 'sso', KEYCLOAK_ISSUER: keycloak.url, KEYCLOAK_CLIENT_ID: 'mail', KEYCLOAK_CLIENT_SECRET: 'x',
      KEYCLOAK_GRUPO_APP: 'PRO/Mail', KEYCLOAK_GRUPO_ADMIN_GLOBAL: 'IT', RESEND_API_KEY: 're_prueba', RESEND_URL: resend.url + '/emails'
    };
    hermes = await arrancar(carpeta, datos, SSO);
    normal = normalizador(direcciones());
    const fuera = con('sin entrar', cliente(hermes.url));
    for (const r of ['yo', 'envios', 'llaves', 'recursos']) await fuera('GET', '/api/admin/' + r);
    await fuera('POST', '/api/admin/probar', correo);
    await fuera('GET', '/sso?code=x&state=y');
    const PROXY = { 'x-forwarded-prefix': '/mail', 'x-forwarded-proto': 'https', 'x-forwarded-host': 'pro.example.test' };
    for (const quien of ['it', 'admin', 'raso', 'dev', 'malo', 'nadie']) {
      const c = con(quien, cliente(hermes.url, quien === 'it' ? {} : PROXY));
      const estado = new URL((await c('GET', '/login')).destino).searchParams.get('state');
      if (quien === 'it') await c('GET', '/sso?code=it&state=' + 'a'.repeat(48));
      const otro = quien === 'it' ? new URL((await c('GET', '/login')).destino).searchParams.get('state') : estado;
      await c('GET', '/sso?code=' + quien + '&state=' + otro);
      await c('GET', '/api/admin/yo');
      if (quien === 'admin') {
        await c('GET', '/login');
        await c('POST', '/api/admin/salir', {});
        await c('GET', '/api/admin/yo');
      }
    }
    // Las llaves de antes siguen valiendo.
    await con('sindri', cliente(hermes.url, erp))('POST', '/api/enviar', correo);
    await hermes.parar();
    pasos.push(normal({ guardado: volcado(datos) }), normal({ resend: recibidos.splice(0) }));

    // En producción sin Keycloak no hay entrada.
    hermes = await arrancar(carpeta, datos, { NODE_ENV: 'production' });
    normal = normalizador(direcciones());
    await con('sin Keycloak', cliente(hermes.url))('GET', '/login');
    await con('sin Keycloak', cliente(hermes.url))('GET', '/api/admin/yo');
    return pasos;
  } finally {
    if (hermes) await hermes.parar();
    resend.cerrar();
    keycloak.cerrar();
  }
}

module.exports = { escenario };
