// La configuración del entorno, comprobada al arrancar: mejor no arrancar que hacerlo a medias.
const VERSION = process.env.APP_VERSION || 'local';

// dev o pro, según el grupo de Keycloak que pone el servidor (PRO/Mail) o APP_ENTORNO.
function entorno() {
  const dicho = String(process.env.APP_ENTORNO || String(process.env.KEYCLOAK_GRUPO_APP || '').replace(/^\/+/, '').split('/')[0]).toLowerCase();
  return ['dev', 'pro'].includes(dicho) ? dicho : 'local';
}

function comprobar(env = process.env) {
  const faltan = env.AUTH_MODO === 'sso' ? ['KEYCLOAK_ISSUER', 'KEYCLOAK_CLIENT_ID'].filter(k => !env[k]) : [];
  const malas = ['PORT', 'MAIL_PROXIES'].filter(k => env[k] && !/^\d+$/.test(env[k]));
  if (faltan.length || malas.length) {
    throw new Error([faltan.length && 'Falta en el entorno: ' + faltan.join(', '), malas.length && 'Tiene que ser un número: ' + malas.join(', ')].filter(Boolean).join('. '));
  }
}

module.exports = { VERSION, entorno, comprobar };
