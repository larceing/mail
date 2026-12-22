// Cliente de la API. Todas las rutas son relativas para que la app funcione bajo cualquier prefijo.

export type Envio = { id: number; app: string; para: string; asunto: string; estado: "enviado" | "fallido"; motivo: string; creado: string };
export type EnvioEntero = Envio & { html: string; adjuntos: string };
export type Llave = { id: number; app: string; remitente: string; creada: string; usada: string | null; revocada: string | null };
export type Recurso = { nombre: string; bytes: number; fecha: string };
export type Yo = { usuario: string; resendActivo: boolean; remitente: string; dominio: string; base: string };
export type Sesion = {
  app: string;
  version: string;
  entorno: "dev" | "pro" | "local";
  portada: string;
  auth: "sso" | "local";
  usuario: { usuario: string; rol: string } | null;
};

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public estado: number,
    public clave = "",
  ) {
    super(mensaje);
  }
}

let alCaducar: () => void = () => undefined;
/** Qué hacer cuando la API dice que ya no hay sesión. */
export function siCaduca(hacer: () => void) {
  alCaducar = hacer;
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch("api/" + ruta, {
      method: metodo,
      credentials: "same-origin",
      headers: cuerpo === undefined ? {} : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi("No hay conexión con el servidor. Comprueba la red y vuelve a intentarlo.", 0, "sin_conexion");
  }
  const datos = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && datos?.clave === "sin_sesion") alCaducar();
    throw new ErrorApi(datos?.error || `Ha ocurrido un error (${r.status}).`, r.status, datos?.clave);
  }
  return datos as T;
}

export const api = {
  get: <T>(r: string) => pedir<T>("GET", r),
  post: <T = unknown>(r: string, c: unknown = {}) => pedir<T>("POST", r, c),
  borrar: <T = unknown>(r: string) => pedir<T>("DELETE", r),
};
