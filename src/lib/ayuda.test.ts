import { expect, it } from "vitest";
import { GLOSARIO, PREGUNTAS } from "./ayuda";

it("el glosario no repite palabras y explica cada una", () => {
  const palabras = GLOSARIO.map(termino => termino.palabra.toLowerCase());
  expect(new Set(palabras).size).toBe(palabras.length);
  for (const termino of GLOSARIO) expect(termino.significado.length).toBeGreaterThan(20);
});

it("cubre las palabras que más confunden al empezar", () => {
  const palabras = GLOSARIO.map(termino => termino.palabra);
  for (const palabra of ["Estadía", "Reingreso", "Cuota", "Titular", "Franco"])
    expect(palabras).toContain(palabra);
});

it("cada pregunta frecuente es una pregunta con respuesta", () => {
  for (const { pregunta, respuesta } of PREGUNTAS) {
    expect(pregunta.length).toBeGreaterThan(10);
    expect(respuesta.length).toBeGreaterThan(30);
  }
});
