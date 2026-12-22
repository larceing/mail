const express = require('express');
const recursos = require('./recursos');

const router = express.Router();
router.get('/recursos', (req, res) => res.json(recursos.lista()));
router.post('/recursos', (req, res) => res.json({ nombre: recursos.guardar(req.body.nombre, req.body.datos) }));
router.delete('/recursos/:nombre', (req, res) => {
  recursos.borrar(req.params.nombre);
  res.json({ ok: true });
});

// La imagen, en público: es lo que cargan los programas de correo.
function publica(req, res) {
  const f = recursos.fichero(req.params.nombre);
  if (!f) return res.status(404).end();
  res.set({ 'Content-Type': f.tipo, 'Cache-Control': 'public, max-age=86400' });
  res.sendFile(f.ruta);
}

module.exports = { router, publica };
