import { expect, it } from "vitest";
import { etapaInactividad, leerUltimaActividad, minutosParaCierre } from "./inactividad";

const MINUTO = 60_000;
const INICIO = 1_800_000_000_000;

it("avisa a los 25 minutos y cierra a los 30", () => {
  expect(etapaInactividad(INICIO + 24 * MINUTO, INICIO)).toBe("activa");
  expect(etapaInactividad(INICIO + 25 * MINUTO, INICIO)).toBe("aviso");
  expect(etapaInactividad(INICIO + 29 * MINUTO + 59_000, INICIO)).toBe("aviso");
  expect(etapaInactividad(INICIO + 30 * MINUTO, INICIO)).toBe("cierre");
});

it("cuenta los minutos que quedan sin bajar de uno", () => {
  expect(minutosParaCierre(INICIO + 25 * MINUTO, INICIO)).toBe(5);
  expect(minutosParaCierre(INICIO + 29 * MINUTO + 30_000, INICIO)).toBe(1);
  expect(minutosParaCierre(INICIO + 31 * MINUTO, INICIO)).toBe(1);
});

it.each([null, "", "abc", "-5", String(INICIO + MINUTO)])(
  "un valor guardado inválido (%j) cuenta como actividad ahora",
  valor => {
    expect(leerUltimaActividad(valor, INICIO)).toBe(INICIO);
  },
);

it("respeta la actividad registrada por otra pestaña", () => {
  expect(leerUltimaActividad(String(INICIO - MINUTO), INICIO)).toBe(INICIO - MINUTO);
});
