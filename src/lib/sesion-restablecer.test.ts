import { expect, it } from "vitest";
import { sesionPermiteRestablecer } from "./sesion-restablecer";

const ahora = 1_800_000_000;

it.each([
  ["recuperación", [{ method: "recovery", timestamp: ahora }]],
  ["invitación", [{ method: "invite", timestamp: ahora }]],
  ["código de un solo uso", [{ method: "otp", timestamp: ahora }]],
  [
    "contraseña y después recuperación",
    [
      { method: "password", timestamp: ahora - 60 },
      { method: "recovery", timestamp: ahora },
    ],
  ],
])("permite elegir contraseña con una sesión de %s", (_caso, amr) => {
  expect(sesionPermiteRestablecer({ sub: "cuenta", amr })).toBe(true);
});

it("una sesión abierta con contraseña tiene que usar Mi cuenta", () => {
  const amr = [{ method: "password", timestamp: ahora }];
  expect(sesionPermiteRestablecer({ sub: "cuenta", amr })).toBe(false);
  expect(sesionPermiteRestablecer({ sub: "cuenta", amr: ["password"] })).toBe(false);
});

it("sin claims no permite nada", () => {
  expect(sesionPermiteRestablecer(null)).toBe(false);
  expect(sesionPermiteRestablecer(undefined)).toBe(false);
});

it("si Supabase no informa el método, no bloquea la recuperación", () => {
  expect(sesionPermiteRestablecer({ sub: "cuenta" })).toBe(true);
});
