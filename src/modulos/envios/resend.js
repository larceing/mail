// Lo único que habla con Resend.
const registro = require('../../plataforma/registro');

const CLAVE = () => process.env.RESEND_API_KEY || '';
const activo = () => !!CLAVE();
let ultimo = 'bien';

// { from, to, subject, html, text, reply_to?, attachments? } -> { ok, id } o { ok: false, motivo }.
async function mandar(cuerpo) {
  if (!activo()) return { ok: false, motivo: 'Falta RESEND_API_KEY: no se envía nada.', clave: 'sin_resend' };
  try {
    const r = await fetch(process.env.RESEND_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + CLAVE(), 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(15000)
    });
    const texto = await r.text();
    ultimo = r.ok ? 'bien' : 'error';
    if (!r.ok) {
      registro.error('resend_rechaza', { estado: r.status, motivo: texto.slice(0, 300).replace(/[^\s@"]+@[^\s@"]+/g, '<correo>') });
      return { ok: false, motivo: 'Resend lo ha rechazado (' + r.status + ').', clave: 'resend_rechaza' };
    }
    let id = '';
    try { id = JSON.parse(texto).id || ''; } catch (e) { /* sin id */ }
    return { ok: true, id };
  } catch (e) {
    ultimo = 'error';
    registro.error('resend_no_contesta', { motivo: e.message });
    return { ok: false, motivo: 'No se ha podido conectar con Resend.', clave: 'resend_no_contesta' };
  }
}

const estado = () => (activo() ? ultimo : 'sin_configurar');

module.exports = { mandar, activo, estado };
