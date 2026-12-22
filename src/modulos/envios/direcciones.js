// Quién envía y a quién. El dominio desde el que se puede enviar es el del remitente por defecto,
// que es el verificado en Resend.
const { ErrorUsuario } = require('../../plataforma/errores');

const MAX_DESTINATARIOS = 50;
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

const remitente = () => process.env.MAIL_REMITENTE || 'Henry Arce <soporte@luiscontacto03.com>';

function dominioPermitido() {
  const m = remitente().match(/@([^>\s]+)>?\s*$/);
  return m ? m[1].toLowerCase() : '';
}

// Vacío (el de siempre), «algo@dominio» o «Nombre <algo@dominio>».
function remitenteValido(r) {
  if (!r) return true;
  const m = String(r).match(/^([^<>"\r\n]{0,80})<([^<>\s]+)>$|^([^<>\s]+)$/);
  const email = m && (m[2] || m[3]);
  return !!email && EMAIL.test(email) && email.toLowerCase().endsWith('@' + dominioPermitido());
}

// Una lista, o un texto separado por comas o puntos y comas.
function destinatarios(para) {
  const lista = (Array.isArray(para) ? para : String(para || '').split(/[,;]/)).map(p => String(p).trim()).filter(Boolean);
  if (!lista.length) throw new ErrorUsuario('para: falta el destinatario.', 400, 'falta_destinatario');
  if (lista.length > MAX_DESTINATARIOS) throw new ErrorUsuario('para: como mucho ' + MAX_DESTINATARIOS + ' direcciones.', 400, 'demasiados_destinatarios');
  const mala = lista.find(p => !EMAIL.test(p) || p.length > 200);
  if (mala) throw new ErrorUsuario('para: «' + mala.slice(0, 80) + '» no es un correo válido.', 400, 'destinatario_no_valido');
  return lista;
}

function responderA(valor) {
  const r = valor ? String(valor).trim() : '';
  if (valor && !EMAIL.test(r)) throw new ErrorUsuario('responder_a: no es un correo válido.', 400, 'responder_no_valido');
  return r;
}

module.exports = { remitente, dominioPermitido, remitenteValido, destinatarios, responderA };
