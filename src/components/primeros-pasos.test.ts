import { expect, it, vi } from "vitest";
vi.mock("@/components/permisos", () => ({
  usePuedeAdministrar: () => false,
  usePuedeGestionar: () => false,
}));
import { pasosPara } from "./primeros-pasos";

it("cada perfil ve solo los pasos que puede hacer y siempre la ayuda", () => {
  expect(pasosPara(true, true).map(paso => paso.href)).toEqual([
    "/accesos",
    "/admision/nueva",
    "/residentes/nuevo",
    "/ayuda",
  ]);
  expect(pasosPara(false, true).map(paso => paso.href)).toEqual([
    "/admision/nueva",
    "/residentes/nuevo",
    "/ayuda",
  ]);
  expect(pasosPara(false, false).map(paso => paso.href)).toEqual(["/ayuda"]);
});
