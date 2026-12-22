// Arranque de Hermes: configuración, datos y servidor web.
const config = require('./src/config');
const registro = require('./src/plataforma/registro');

try {
  config.comprobar();
  require('./src/datos/migraciones').migrar();
  const puerto = Number(process.env.PORT) || 3000;
  const servidor = require('./src/app').crear().listen(puerto, () => registro.info('arrancado', {
    puerto, version: config.VERSION, resend: require('./src/modulos/envios/resend').estado()
  }));

  // Al parar, se terminan las peticiones en curso.
  process.on('SIGTERM', () => {
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  });
} catch (e) {
  registro.error('no_arranca', { motivo: e.message, pila: e.stack });
  process.exit(1);
}
