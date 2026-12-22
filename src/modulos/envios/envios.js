// Componer, enviar por Resend y dejarlo anotado, salga bien o mal.
const { bd, ahora } = require('../../datos/bd');
const { ErrorUsuario } = require('../../plataforma/errores');
const { componer } = require('../plantilla/plantilla');
const { adjuntosDe } = require('./adjuntos');
const { destinatarios, remitente, responderA } = require('./direcciones');
const resend = require('./resend');

const MAX_HTML = 200 * 1024;

// Apps que mandan el correo ya hecho (html + texto) en vez de bloques. Hoy, la captación de n8n,
// que lleva su propio formato. Las demás van con bloques, todo escapado.
const htmlPropio = () => String(process.env.MAIL_HTML_PROPIO ?? 'captacion').split(',').map(a => a.trim()).filter(Boolean);

function correoPropio(app, datos) {
  if (!htmlPropio().includes(app)) throw new ErrorUsuario('html: esta llave no puede mandar el correo ya hecho; usa bloques.', 403, 'html_no_permitido');
  const asunto = String(datos.asunto || '').replace(/[\r\n]+/g, ' ').trim();
  if (!asunto || asunto.length > 250) throw new ErrorUsuario('asunto: falta o es demasiado largo.', 400, 'asunto_no_valido');
  const html = String(datos.html || '');
  const texto = String(datos.texto || '').trim();
  if (!texto) throw new ErrorUsuario('texto: con html hay que mandar también la versión en texto.', 400, 'falta_texto');
  if (Buffer.byteLength(html) > MAX_HTML || Buffer.byteLength(texto) > MAX_HTML) throw new ErrorUsuario('html: demasiado grande.', 400, 'html_grande');
  return { asunto, html, texto };
}

// datos: { para, asunto, bloques | mensaje (+ boton) | html + texto, pie?, responder_a?, adjuntos? }
async function enviar(app, desde, datos) {
  const para = destinatarios(datos.para);
  const adjuntos = adjuntosDe(datos.adjuntos);
  const correo = datos.html != null ? correoPropio(app, datos) : componer(datos);
  const responder = responderA(datos.responder_a);

  const r = await resend.mandar({
    from: desde || remitente(), to: para, subject: correo.asunto, html: correo.html, text: correo.texto,
    ...(responder ? { reply_to: responder } : {}),
    ...(adjuntos.length ? { attachments: adjuntos } : {})
  });

  // Del adjunto se anota solo el nombre: el fichero no se guarda.
  const id = Number(bd.prepare('INSERT INTO envio (app, para, asunto, estado, motivo, resend_id, html, adjuntos, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(app, para.join(', '), correo.asunto, r.ok ? 'enviado' : 'fallido', r.motivo || '', r.id || '', correo.html,
      adjuntos.map(a => a.filename).join(', '), ahora()).lastInsertRowid);

  if (!r.ok) throw new ErrorUsuario(r.motivo, 502, r.clave, { id });
  return { id, enviado: true, adjuntos: adjuntos.length };
}

// Los últimos 200, con filtro por app y por destinatario o asunto.
function lista(filtro) {
  const q = '%' + String(filtro.q || '').trim() + '%';
  const app = String(filtro.app || '').trim();
  return bd.prepare(
    "SELECT id, app, para, asunto, estado, motivo, creado FROM envio WHERE (? = '' OR app = ?) AND (para LIKE ? OR asunto LIKE ?) ORDER BY id DESC LIMIT 200"
  ).all(app, app, q, q);
}

function uno(id) {
  const e = bd.prepare('SELECT * FROM envio WHERE id = ?').get(Number(id));
  if (!e) throw new ErrorUsuario('No existe.', 404, 'envio_no_encontrado');
  return e;
}

module.exports = { enviar, lista, uno };
