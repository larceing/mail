const test = require('node:test');
const assert = require('node:assert');
const { prefijoDe, portadaDe, conPrefijo } = require('./prefijo');

test('el prefijo solo se acepta si es una ruta', () => {
  const de = v => prefijoDe({ headers: { 'x-forwarded-prefix': v } });
  assert.deepStrictEqual(['/mail/', '/a/b', '//otra.test', '/x"y', undefined].map(de), ['/mail', '/a/b', '', '', '']);
});

test('las direcciones llevan el prefijo una sola vez', () => {
  assert.deepStrictEqual(['/login', '/mail/login', 'https://x.test', '//x.test'].map(u => conPrefijo('/mail', u)), ['/mail/login', '/mail/login', 'https://x.test', '//x.test']);
  assert.deepStrictEqual(['/mail', '/a/mail', ''].map(portadaDe), ['/', '/a/', '']);
});
