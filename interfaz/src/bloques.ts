// Los bloques de un correo, como los pide la API (`POST /api/enviar`).
import type { Clave } from "./i18n";

export type Tipo = "titulo" | "texto" | "boton" | "imagen" | "video" | "capacidades" | "nota" | "separador";
/** Un bloque tal como se escribe: las capacidades van en líneas «icono | título | texto». */
export type Bloque = { n: number; tipo: Tipo; datos: Record<string, string> };

/** Campos de cada tipo: [clave, etiqueta, varias líneas]. */
export const CAMPOS: Record<Tipo, [string, Clave, boolean?][]> = {
  titulo: [["texto", "bloque.titulo"]],
  texto: [["texto", "campo.texto", true]],
  boton: [["texto", "campo.botonTexto"], ["url", "campo.url"]],
  imagen: [["url", "campo.imagen"], ["alt", "campo.alt"], ["enlace", "campo.enlace"]],
  video: [["gif", "campo.gif"], ["url", "campo.video"], ["texto", "campo.videoTexto"]],
  capacidades: [["items", "campo.capacidades", true]],
  nota: [["texto", "campo.nota", true]],
  separador: [],
};
export const TIPOS = Object.keys(CAMPOS) as Tipo[];

function tarjeta(linea: string) {
  const p = linea.split("|").map((x) => x.trim());
  if (p.length === 1) return { titulo: p[0] };
  if (p.length === 2) return { titulo: p[0], texto: p[1] };
  return { icono: p[0], titulo: p[1], texto: p.slice(2).join(" | ") };
}

export type Correo = { asunto: string; bloques: Record<string, unknown>[]; pie?: string };
export function correo(asunto: string, bloques: Bloque[], pie: string): Correo {
  return {
    asunto: asunto || "Asunto",
    bloques: bloques.map(({ tipo, datos }) =>
      tipo === "capacidades" ? { tipo, items: (datos.items ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map(tarjeta) } : { tipo, ...datos },
    ),
    ...(pie.trim() ? { pie: pie.trim() } : {}),
  };
}
