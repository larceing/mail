// Las tablas de siempre. En una instalación de antes ya existen y no cambian.
module.exports = bd => {
  bd.exec(`
    CREATE TABLE IF NOT EXISTS llave (
      id INTEGER PRIMARY KEY,
      app TEXT NOT NULL,
      hash TEXT NOT NULL UNIQUE,
      remitente TEXT NOT NULL DEFAULT '',
      creada TEXT NOT NULL,
      usada TEXT,
      revocada TEXT
    );
    CREATE TABLE IF NOT EXISTS envio (
      id INTEGER PRIMARY KEY,
      app TEXT NOT NULL,
      para TEXT NOT NULL,
      asunto TEXT NOT NULL,
      estado TEXT NOT NULL,
      motivo TEXT NOT NULL DEFAULT '',
      resend_id TEXT NOT NULL DEFAULT '',
      html TEXT NOT NULL,
      creado TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_envio_creado ON envio (creado);
    CREATE TABLE IF NOT EXISTS sesion (
      token_hash TEXT PRIMARY KEY,
      usuario TEXT NOT NULL,
      caduca TEXT NOT NULL
    );
  `);
  // Las primeras instalaciones no tenían adjuntos.
  const columnas = bd.prepare('PRAGMA table_info(envio)').all().map(c => c.name);
  if (!columnas.includes('adjuntos')) bd.exec("ALTER TABLE envio ADD COLUMN adjuntos TEXT NOT NULL DEFAULT ''");
};
