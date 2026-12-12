import { describe, expect, it } from "vitest";
import {
  PASOS_RECORRIDO,
  avisoLargoContrasena,
  caracteresFaltantes,
  horaVencimiento,
  mensajeWhatsApp,
  mensajeWhatsAppNuevaContrasena,
} from "./bienvenida";

describe("horaVencimiento", () => {
  it("suma una hora y la muestra en hora de Argentina", () => {
    // 18:30 UTC son las 15:30 en Buenos Aires.
    expect(horaVencimiento(new Date("2026-12-12T18:30:00Z"))).toBe("16:30");
  });
});

describe("mensajeWhatsApp", () => {
  const mensaje = mensajeWhatsApp({
    enlace: "https://residencia.test/bienvenida?token_hash=ab&type=invite",
    correo: "ana@ejemplo.com",
    vence: "16:30",
  });

  it("dice qué tocar, cuál es el usuario y cuándo vence", () => {
    expect(mensaje).toContain("https://residencia.test/bienvenida?token_hash=ab");
    expect(mensaje).toContain("«Empezar»");
    expect(mensaje).toContain("Tu usuario es: ana@ejemplo.com");
    expect(mensaje).toContain("vence hoy a las 16:30");
    expect(mensaje).toContain("avisame y te mando otro");
  });

  it("deja el enlace solo en su renglón para que WhatsApp lo reconozca", () => {
    expect(mensaje.split("\n")).toContain(
      "https://residencia.test/bienvenida?token_hash=ab&type=invite",
    );
  });
});

describe("largo de la contraseña", () => {
  it.each([
    ["", 12, "Tiene que tener al menos 12 letras, números o espacios."],
    ["mate", 8, "Faltan 8 más."],
    ["mate con fa", 1, "Falta 1 más."],
    ["mate con facturas", 0, "Largo correcto."],
  ])("con «%s» faltan %i", (contrasena, faltan, aviso) => {
    expect(caracteresFaltantes(contrasena)).toBe(faltan);
    expect(avisoLargoContrasena(contrasena)).toBe(aviso);
  });

  it("cuenta cada letra con tilde o eñe como una sola", () => {
    expect(caracteresFaltantes("ñandú")).toBe(7);
  });
});

it("el recorrido tiene pasos cortos con título y texto", () => {
  expect(PASOS_RECORRIDO.length).toBeGreaterThanOrEqual(3);
  for (const paso of PASOS_RECORRIDO) {
    expect(paso.titulo.length).toBeGreaterThan(0);
    expect(paso.texto.length).toBeLessThan(160);
  }
});

describe("mensajeWhatsAppNuevaContrasena", () => {
  it("dice qué tocar, que el usuario sigue igual y cuándo vence", () => {
    const mensaje = mensajeWhatsAppNuevaContrasena({
      enlace: "https://ejemplo.test/bienvenida?token_hash=abc&type=recovery",
      correo: "ana@ejemplo.com",
      vence: "16:30",
    });
    expect(mensaje).toContain("contraseña nueva");
    expect(mensaje).toContain("«Empezar»");
    expect(mensaje).toContain("Tu usuario sigue siendo: ana@ejemplo.com");
    expect(mensaje).toContain("vence hoy a las 16:30");
    expect(mensaje.split("\n")).toContain(
      "https://ejemplo.test/bienvenida?token_hash=abc&type=recovery",
    );
  });
});
