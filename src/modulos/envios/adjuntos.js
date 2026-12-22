// Los ficheros que acompañan a un correo. Resend admite hasta 40 MB; aquí bastante menos, que el
// JSON viaja entero en memoria.
const { ErrorUsuario } = require('../../plataforma/errores');

const MAX_ADJUNTOS = 5;
const MAX_BYTES = 10 * 1024 * 1024;
// Lo que los programas de correo suelen bloquear o marcar como peligroso.
const PROHIBIDA = /\.(exe|bat|cmd|com|scr|pif|js|jse|vbs|vbe|msi|ps1|jar|lnk|hta|cpl|dll|reg|sh)$/i;

const error = (mensaje, clave) => new ErrorUsuario('adjuntos' + mensaje, 400, clave);

// [{ nombre, contenido (base64) }] -> la lista como la pide Resend.
function adjuntosDe(lista) {
  if (lista == null) return [];
  if (!Array.isArray(lista)) throw error(': tiene que ser una lista.', 'adjuntos_no_validos');
  if (lista.length > MAX_ADJUNTOS) throw error(': como mucho ' + MAX_ADJUNTOS + '.', 'demasiados_adjuntos');
  let total = 0;
  return lista.map((a, i) => {
    const nombre = String((a && a.nombre) || '').trim();
    if (!nombre || nombre.length > 150 || /[\\/\r\n\0<>:"|?*]/.test(nombre) || !/\.[A-Za-z0-9]{1,8}$/.test(nombre)) {
      throw error('[' + i + ']: el nombre tiene que ser un fichero con extensión (factura.pdf), sin barras.', 'adjunto_sin_nombre');
    }
    if (PROHIBIDA.test(nombre)) throw error('[' + i + ']: ese tipo de fichero no se envía.', 'adjunto_prohibido');
    const contenido = String((a && a.contenido) || '').replace(/\s+/g, '');
    if (!contenido || !/^[A-Za-z0-9+/]+={0,2}$/.test(contenido)) throw error('[' + i + ']: el contenido tiene que ir en base64.', 'adjunto_ilegible');
    total += Buffer.byteLength(contenido, 'base64');
    if (total > MAX_BYTES) throw error(': entre todos, como mucho ' + (MAX_BYTES / 1024 / 1024) + ' MB.', 'adjuntos_grandes');
    return { filename: nombre, content: contenido };
  });
}

module.exports = { adjuntosDe };
