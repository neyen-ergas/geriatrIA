import { renderConPermisos } from "@/test/render-con-permisos";
import { describe, expect, it } from "vitest";
import { CuotaMensual } from "./cuota-mensual";

const cuenta = {
  id: "estadia",
  monthly_fee: 450000,
  due_day: 10,
  currency: "ARS",
  discharged_at: null,
};

describe("cuota mensual de la cuenta", () => {
  it("dice cuánto se cobra, cuándo vence y dónde cambiarlo", () => {
    const html = renderConPermisos(<CuotaMensual cuenta={cuenta} />);
    expect(html).toContain("450.000,00");
    expect(html).toContain("vence el día 10");
    expect(html).toContain("se crea sola");
    expect(html).toContain('href="/residentes/estadia/editar"');
    expect(html).toContain("Cambiar cuota mensual");
  });

  it("sin cuota mensual avisa que no se crean solas", () => {
    const html = renderConPermisos(
      <CuotaMensual cuenta={{ ...cuenta, monthly_fee: 0 }} />,
    );
    expect(html).toContain("no se crean cuotas solas");
    expect(html).toContain("Cargar cuota mensual");
  });

  it("solo lectura ve el dato sin el botón para cambiarlo", () => {
    const html = renderConPermisos(<CuotaMensual cuenta={cuenta} />, "readonly");
    expect(html).toContain("vence el día 10");
    expect(html).not.toContain("/editar");
  });

  it("una estadía dada de baja no muestra cuota mensual", () => {
    const html = renderConPermisos(
      <CuotaMensual cuenta={{ ...cuenta, discharged_at: "2026-11-30" }} />,
    );
    expect(html).toBe("");
  });
});
