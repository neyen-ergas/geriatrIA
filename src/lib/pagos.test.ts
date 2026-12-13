import { describe, expect, it } from "vitest";
import {
  enlaceContabilidad,
  enlaceTelefono,
  formatearMontos,
  resumirCobro,
  totalVencido,
  vistaCuentas,
} from "./pagos";

const familiar = {
  first_name: "Marta",
  last_name: "Gómez",
  relationship: "Hija",
  phone: "11 5555-0101",
  is_payment_responsible: false,
  is_emergency_contact: false,
};

describe("cobro de una cuenta", () => {
  it("separa lo vencido de lo que todavía no venció y suma por moneda", () => {
    const cobro = resumirCobro(
      [
        { balance: 1000.1, currency: "ARS", is_overdue: true },
        { balance: 500.2, currency: "ARS", is_overdue: true },
        { balance: 800, currency: "ARS", is_overdue: false },
        { balance: 30, currency: "USD", is_overdue: true },
      ],
      [],
    );
    expect(cobro.vencido).toEqual({ ARS: 1500.3, USD: 30 });
    expect(cobro.porVencer).toEqual({ ARS: 800 });
    expect(totalVencido(cobro)).toBeCloseTo(1530.3);
    expect(cobro.contacto).toBeNull();
  });

  it("ignora saldos en cero o incompletos en vez de inventar deuda", () => {
    const cobro = resumirCobro(
      [
        { balance: 0, currency: "ARS", is_overdue: true },
        { balance: null, currency: "ARS", is_overdue: true },
        { balance: 10, currency: null, is_overdue: true },
      ],
      [],
    );
    expect(cobro.vencido).toEqual({});
    expect(totalVencido(undefined)).toBe(0);
  });

  it("prefiere al responsable de pago, después al contacto de emergencia", () => {
    const emergencia = { ...familiar, first_name: "Luis", is_emergency_contact: true };
    const paga = { ...familiar, first_name: "Ana", is_payment_responsible: true };
    expect(resumirCobro([], [familiar, emergencia, paga]).contacto).toEqual({
      nombre: "Ana Gómez",
      relacion: "Hija",
      telefono: "11 5555-0101",
      responsable: true,
    });
    expect(resumirCobro([], [familiar, emergencia]).contacto?.nombre).toBe("Luis Gómez");
    expect(resumirCobro([], [familiar]).contacto?.responsable).toBe(false);
  });

  it("formatea varias monedas sin mezclarlas", () => {
    expect(formatearMontos({ USD: 30, ARS: 1500 })).toMatch(
      /^ARS\s1\.500,00 \+ USD\s30,00$/,
    );
  });
});

describe("enlaces de Pagos", () => {
  it("arma el enlace de cada lista y acepta el booleano anterior", () => {
    expect(enlaceContabilidad(1)).toBe("/contabilidad");
    expect(enlaceContabilidad(2, "deben", "Ana")).toBe(
      "/contabilidad?estado=deben&buscar=Ana&pagina=2",
    );
    expect(enlaceContabilidad(1, true)).toBe("/contabilidad?estado=bajas");
    expect(enlaceContabilidad(1, false)).toBe("/contabilidad");
  });

  it("solo reconoce las listas que existen", () => {
    expect(vistaCuentas("deben")).toBe("deben");
    expect(vistaCuentas("bajas")).toBe("bajas");
    expect(vistaCuentas("otra")).toBe("activos");
    expect(vistaCuentas(["deben"])).toBe("activos");
  });

  it("limpia el teléfono para llamar y descarta lo que no es un número", () => {
    expect(enlaceTelefono("+54 9 11 5555-0101")).toBe("tel:+5491155550101");
    expect(enlaceTelefono("11 5555+0101")).toBe("tel:1155550101");
    expect(enlaceTelefono("sin número")).toBeNull();
  });
});
