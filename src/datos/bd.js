// Un fichero SQLite en /datos, el volumen que da el servidor: llaves, envíos y sesiones.
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATOS = process.env.MAIL_DATOS || '/datos';
fs.mkdirSync(DATOS, { recursive: true });

const bd = new DatabaseSync(path.join(DATOS, 'mail.db'));
// Al cambiar de versión puede haber dos copias un momento: la segunda espera su turno.
bd.exec('PRAGMA busy_timeout = 10000; PRAGMA journal_mode = WAL;');

const ahora = () => new Date().toISOString();

module.exports = { bd, ahora, DATOS };
