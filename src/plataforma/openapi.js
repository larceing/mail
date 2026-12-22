// La API descrita en OpenAPI, sacada de las rutas que hay montadas: no se puede quedar atrás.
const ERROR = {
  type: 'object',
  properties: { ok: { type: 'boolean' }, error: { type: 'string' }, clave: { type: 'string' }, peticion: { type: 'string' }, id: { type: 'integer' } }
};
const TEXTO = { type: 'string' };
const CORREO = {
  type: 'object',
  required: ['asunto'],
  properties: {
    para: { oneOf: [{ type: 'array', items: TEXTO, maxItems: 50 }, TEXTO] },
    asunto: { type: 'string', maxLength: 250 },
    bloques: { type: 'array', maxItems: 40, items: { type: 'object', required: ['tipo'], properties: { tipo: { enum: ['titulo', 'texto', 'boton', 'imagen', 'video', 'capacidades', 'tabla', 'nota', 'separador'] } } } },
    mensaje: TEXTO,
    boton: { type: 'object', properties: { texto: TEXTO, url: TEXTO } },
    html: TEXTO,
    texto: TEXTO,
    pie: TEXTO,
    responder_a: TEXTO,
    adjuntos: { type: 'array', maxItems: 5, items: { type: 'object', required: ['nombre', 'contenido'], properties: { nombre: TEXTO, contenido: { type: 'string', contentEncoding: 'base64' } } } }
  }
};
const CUERPOS = { '/enviar': CORREO, '/vista': CORREO, '/admin/probar': CORREO, '/admin/vista': CORREO };

/** @param {[string, any][]} partes prefijo y router de cada parte de la API */
const rutasDe = partes => partes.flatMap(([prefijo, router]) => router.stack.filter(c => c.route)
  .flatMap(c => Object.keys(c.route.methods).map(metodo => ({ metodo, ruta: prefijo + c.route.path }))));

function openapi(partes, version, prefijo) {
  const paths = {};
  for (const { metodo, ruta } of rutasDe(partes)) {
    const direccion = ruta.replace(/:(\w+)/g, '{$1}');
    paths[direccion] = {
      ...paths[direccion],
      [metodo]: {
        tags: [ruta.startsWith('/admin') ? 'pantalla' : 'apps'],
        security: [ruta.startsWith('/admin') ? { sesion: [] } : { llave: [] }],
        parameters: [...ruta.matchAll(/:(\w+)/g)].map(m => ({ name: m[1], in: 'path', required: true, schema: TEXTO })),
        ...(metodo === 'post' ? { requestBody: { content: { 'application/json': { schema: CUERPOS[ruta] || { type: 'object' } } } } } : {}),
        responses: {
          200: { description: 'Correcto' },
          default: { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
        }
      }
    };
  }
  return {
    openapi: '3.1.0',
    info: { title: 'Hermes', version },
    servers: [{ url: prefijo + '/api/v1' }],
    components: {
      schemas: { Error: ERROR },
      securitySchemes: { sesion: { type: 'apiKey', in: 'cookie', name: 'mail_sesion' }, llave: { type: 'http', scheme: 'bearer' } }
    },
    paths
  };
}

module.exports = { openapi };
