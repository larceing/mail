# Guía para agentes (larceing/mail)

Hermes: el correo de todas las apps, con la marca. Por dentro sigue siendo `mail`: ruta `/mail/`, grupo `Mail`.
Interfaz y documentación en español; las pantallas, también en inglés.

- **La referencia es el framework, nunca otra app.** Lo que falte se añade antes al framework.
- **Las conexiones no se rompen.** Direcciones, llaves, bloques, mensajes de error y el HTML de los correos son
  los de `tests/contrato/esperado.json`, grabado con la versión de antes del framework. No se vuelve a grabar
  para que pase una prueba.
- Las llaves se guardan como huella (sha256) y se ven una sola vez. No se escriben en registros, pruebas ni documentos.
- El servidor va por módulos en `src/modulos/<módulo>/`: `rutas.js` solo recibe y responde. Lo común, en `src/plataforma/`.
- Los errores son `ErrorUsuario(mensaje, estado, clave)`, con una clave estable que se traduce en `interfaz/src/i18n/errores.ts`.
- `src/modulos/plantilla/plantilla.js` escapa todo lo que llega. El HTML va con tablas y estilos en línea a propósito
  (Outlook, Gmail).
- El esquema solo cambia con una migración nueva en `src/datos/migraciones/`, compatible con la versión anterior.
- La API vive en `/api/v1/` y, por compatibilidad, en `/api/`. Se describe sola en `/api/v1/openapi.json`.
- Las pantallas usan rutas relativas y a todo el ancho; cada texto va en `i18n/es.ts` y `en.ts`.
- Se miran en 320, 390, 820 y 1366 px, en claro y en oscuro.
- Datos de ejemplo siempre inventados. Las pruebas usan un Resend de mentira: nunca se envía nada de verdad.
- DEV antes que PRO; a PRO, con copia de `/datos` y el sí del responsable.
- Antes de subir: `npm run lint`, `npm run cobertura` y, en `interfaz/`, `npm test` y `npm run build`.

## Excepciones al estándar

- SQLite en `/datos` en vez de Postgres: los datos ya están ahí y una sola copia de la app los usa.
- Puerto 3000 y dirección `/mail/`: son los de siempre y otras apps los usan.
- El límite por llave se cuenta en memoria: hay una sola copia de la app.
- Solo entra quien administra: no hay vista de cliente ni campana de avisos.
