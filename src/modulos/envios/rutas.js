const express = require('express');
const { ruta } = require('../../plataforma/util');
const { componer } = require('../plantilla/plantilla');
const { appDeLlave } = require('../llaves/llaves');
const envios = require('./envios');

// Lo que usan las demás apps, con su llave.
const apps = express.Router();
const conLlave = hacer => ruta(async (req, res) => {
  const llave = appDeLlave(req);
  req.app_llave = llave.app;
  res.json(await hacer(llave, req.body || {}));
});
apps.post('/enviar', conLlave((llave, datos) => envios.enviar(llave.app, llave.remitente, datos)));
apps.post('/vista', conLlave((llave, datos) => componer(datos)));

// La pantalla.
const pantalla = express.Router();
pantalla.get('/envios', (req, res) => res.json(envios.lista(req.query)));
pantalla.get('/envios/:id', (req, res) => res.json(envios.uno(req.params.id)));
pantalla.post('/vista', (req, res) => res.json(componer(req.body || {})));
pantalla.post('/probar', ruta(async (req, res) => res.json(await envios.enviar('mail', '', req.body || {}))));

module.exports = { apps, pantalla };
