// Resend y Keycloak de mentira: apuntan lo que reciben y contestan lo justo.
const http = require('http');

const ESTADO = { resend: 'bien', refresco: 'bien' };

function levantar(contestar) {
  return new Promise(listo => {
    const srv = http.createServer((req, res) => {
      const trozos = [];
      req.on('data', d => trozos.push(d));
      req.on('end', () => {
        const responder = (estado, datos) => { res.writeHead(estado, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(datos)); };
        contestar(req, String(Buffer.concat(trozos)), responder);
      });
    }).listen(0, '127.0.0.1', () => listo({ srv, url: 'http://127.0.0.1:' + /** @type {any} */ (srv.address()).port, cerrar: () => { srv.closeAllConnections(); srv.close(); } }));
  });
}

const resend = recibidos => levantar((req, cuerpo, responder) => {
  if (ESTADO.resend === 'cortado') return req.socket.destroy();
  recibidos.push({ metodo: req.method, ruta: req.url, llave: req.headers.authorization, datos: JSON.parse(cuerpo) });
  if (ESTADO.resend === 'rechaza') return responder(422, { message: 'no' });
  responder(200, { id: 're_' + recibidos.length });
});

// El `code` dice quién entra.
const GRUPOS = { it: ['/IT'], admin: ['/PRO/Mail/Admin'], raso: ['/PRO/Mail'], dev: ['/DEV/Mail/Admin'] };
const keycloak = () => levantar((req, cuerpo, responder) => {
  if (req.url === '/protocol/openid-connect/token') {
    const p = new URLSearchParams(cuerpo);
    if (p.get('grant_type') === 'refresh_token') {
      if (ESTADO.refresco === 'caido') return responder(503, {});
      if (ESTADO.refresco === 'no') return responder(400, { error: 'invalid_grant' });
      const quien = ESTADO.refresco === 'sin grupo' ? 'raso' : p.get('refresh_token').replace('refresco-', '');
      return responder(200, { access_token: 'token-' + quien, refresh_token: p.get('refresh_token') });
    }
    const code = p.get('code');
    return code === 'malo' ? responder(400, {}) : responder(200, { access_token: 'token-' + code, refresh_token: 'refresco-' + code });
  }
  const quien = String(req.headers.authorization || '').replace('Bearer token-', '');
  if (!GRUPOS[quien]) return responder(401, {});
  responder(200, { preferred_username: quien, groups: GRUPOS[quien] });
});

module.exports = { ESTADO, resend, keycloak };
