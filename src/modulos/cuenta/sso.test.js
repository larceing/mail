const test = require('node:test');
const assert = require('node:assert');
const { esAdmin } = require('./sso');

test('entra IT o quien administra Hermes en ese entorno', () => {
  Object.assign(process.env, { KEYCLOAK_GRUPO_APP: 'PRO/Mail', KEYCLOAK_GRUPO_ADMIN_GLOBAL: 'IT' });
  assert.deepStrictEqual([['/IT'], ['/PRO/Mail/Admin'], ['/PRO/Mail'], ['/DEV/Mail/Admin'], undefined].map(esAdmin), [true, true, false, false, false]);
});
