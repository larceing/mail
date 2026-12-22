import { expect, test } from "vitest";
import { correo } from "./bloques";

test("lo que se escribe pasa a lo que pide la API", () => {
  expect(correo("", [{ n: 1, tipo: "titulo", datos: { texto: "Hola" } }, { n: 2, tipo: "capacidades", datos: { items: "Una\n\nDos | texto\n⚡ | Tres | a | b" } }], " Pie ")).toEqual({
    asunto: "Asunto",
    bloques: [
      { tipo: "titulo", texto: "Hola" },
      { tipo: "capacidades", items: [{ titulo: "Una" }, { titulo: "Dos", texto: "texto" }, { icono: "⚡", titulo: "Tres", texto: "a | b" }] },
    ],
    pie: "Pie",
  });
  expect(correo("A", [], "")).toEqual({ asunto: "A", bloques: [] });
});
