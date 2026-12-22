// Todas las rutas de la API: las de las apps, con su llave, y las de la pantalla, con sesión.
const express = require('express');
const { auditar } = require('./plataforma/auditoria');
const { baseDe } = require('./plataforma/prefijo');
const cuenta = require('./modulos/cuenta/cuenta');
const { dominioPermitido, remitente } = require('./modulos/envios/direcciones');
const resend = require('./modulos/envios/resend');
const envios = require('./modulos/envios/rutas');
const llaves = require('./modulos/llaves/rutas');
const recursos = require('./modulos/recursos/rutas');

const admin = express.Router();
admin.use(cuenta.requiere, auditar);
admin.get('/yo', (req, res) => res.json({
  usuario: req.usuario, resendActivo: resend.activo(), remitente: remitente(), dominio: dominioPermitido(), base: baseDe(req)
}));
admin.post('/salir', cuenta.salir);
admin.use(envios.pantalla, llaves, recursos.router);

const api = express.Router();
api.use(envios.apps);
api.use('/admin', admin);

module.exports = { api, partes: [['', envios.apps], ['/admin', admin], ['/admin', envios.pantalla], ['/admin', llaves], ['/admin', recursos.router]] };
