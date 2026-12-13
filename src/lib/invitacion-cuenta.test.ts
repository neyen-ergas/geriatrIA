import { describe, expect, it } from "vitest";
import {
  esTipoEnlace,
  mensajeInvitacion,
  mensajeNuevaContrasena,
  rutaInvitacion,
  rutaNuevaContrasena,
  validarInvitacion,
} from "./invitacion-cuenta";

function formulario(correo: string, rol: string): FormData {
  const datos = new FormData();
  datos.set("correo", correo);
  datos.set("rol", rol);
  return datos;
}

describe("validarInvitacion", () => {
  it("normaliza el correo y acepta los tres perfiles", () => {
    for (const rol of ["admin", "management", "readonly"]) {
      const resultado = validarInvitacion(formulario("  Ana.Perez@Ejemplo.COM ", rol));
      expect(resultado).toEqual({
        ok: true,
        valores: { correo: "ana.perez@ejemplo.com", rol },
      });
    }
  });

  it.each(["", "ana", "ana@", "ana @ejemplo.com", `${"a".repeat(250)}@ej.com`])(
    "rechaza el correo %j con un ejemplo",
    correo => {
      const resultado = validarInvitacion(formulario(correo, "readonly"));
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error).toContain("por ejemplo");
    },
  );

  it("rechaza un perfil inventado", () => {
    expect(validarInvitacion(formulario("ana@ejemplo.com", "dueño")).ok).toBe(false);
  });
});

describe("mensajeInvitacion", () => {
  it("explica qué hacer cuando el correo ya existe", () => {
    expect(mensajeInvitacion("correo_existente")).toContain("lista de abajo");
  });

  it.each([undefined, 42, "otro", "constructor"])(
    "usa un mensaje genérico para %j",
    codigo => {
      expect(mensajeInvitacion(codigo)).toContain("No se pudo crear la invitación");
    },
  );
});

describe("rutaInvitacion", () => {
  it("arma la ruta de la bienvenida con el token de Supabase", () => {
    expect(rutaInvitacion("ab12".repeat(14))).toBe(
      `/bienvenida?token_hash=${"ab12".repeat(14)}&type=invite`,
    );
  });

  it.each([undefined, null, 42, "", "corto", "x&type=recovery", "a".repeat(129)])(
    "rechaza %s",
    valor => {
      expect(rutaInvitacion(valor)).toBeNull();
    },
  );
});

describe("enlace de contraseña nueva", () => {
  it("arma la ruta de recuperación solo con un token de Supabase", () => {
    expect(rutaNuevaContrasena("ab".repeat(28))).toBe(
      `/bienvenida?token_hash=${"ab".repeat(28)}&type=recovery`,
    );
    expect(rutaNuevaContrasena("x&type=invite")).toBeNull();
    expect(rutaNuevaContrasena(undefined)).toBeNull();
  });

  it("acepta el token del correo de recuperación, que trae el prefijo pkce_", () => {
    expect(rutaNuevaContrasena(`pkce_${"ab".repeat(28)}`)).toBe(
      `/bienvenida?token_hash=pkce_${"ab".repeat(28)}&type=recovery`,
    );
    expect(rutaNuevaContrasena("pkce_")).toBeNull();
    expect(rutaNuevaContrasena(`pkce_pkce_${"ab".repeat(28)}`)).toBeNull();
    expect(rutaNuevaContrasena(`PKCE${"ab".repeat(28)}`)).toBeNull();
  });

  it("acepta solo los dos tipos de enlace que se mandan por WhatsApp", () => {
    expect(esTipoEnlace("invite")).toBe(true);
    expect(esTipoEnlace("recovery")).toBe(true);
    expect(esTipoEnlace("magiclink")).toBe(false);
    expect(esTipoEnlace(null)).toBe(false);
  });

  it("explica qué hacer con una cuenta suspendida y oculta errores desconocidos", () => {
    expect(mensajeNuevaContrasena("suspendida")).toContain("habilitá el acceso");
    expect(mensajeNuevaContrasena("otra cosa")).toContain("No se pudo crear el enlace");
  });
});
