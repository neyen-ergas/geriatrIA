import { describe, expect, it } from "vitest";
import { esLocal, extraerPoliticas, referenciaProyecto } from "./backup-residencia.mjs";
import { literalSeguro, prepararRoles } from "./restaurar-residencia.mjs";

describe("referenciaProyecto", () => {
  it("toma la referencia del subdominio de Supabase", () => {
    expect(referenciaProyecto("https://abcdefghijklmnopqrst.supabase.co")).toBe(
      "abcdefghijklmnopqrst",
    );
  });

  it("identifica la instalación local", () => {
    expect(referenciaProyecto("http://127.0.0.1:54321")).toBe("local");
    expect(esLocal("postgresql://postgres:postgres@127.0.0.1:54322/postgres")).toBe(true);
  });

  it("rechaza un dominio que no tiene forma de referencia", () => {
    expect(() => referenciaProyecto("https://mi-residencia.example.com")).toThrow();
  });
});

describe("extraerPoliticas", () => {
  it("devuelve solo las políticas, incluidas las de varias líneas", () => {
    const sql = [
      'CREATE TABLE "storage"."objects" (id uuid);',
      'CREATE POLICY "a" ON "storage"."objects" FOR SELECT USING (true);',
      'CREATE POLICY "b" ON "storage"."objects" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1',
      '   FROM "public"."payments")));',
      'ALTER TABLE "storage"."objects" ENABLE ROW LEVEL SECURITY;',
    ].join("\n");
    expect(extraerPoliticas(sql)).toEqual([
      'CREATE POLICY "a" ON "storage"."objects" FOR SELECT USING (true);',
      'CREATE POLICY "b" ON "storage"."objects" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1\n   FROM "public"."payments")));',
    ]);
  });

  it("falla ante una política sin terminar", () => {
    expect(() => extraerPoliticas('CREATE POLICY "a" ON "storage"."objects"')).toThrow();
  });
});

describe("prepararRoles", () => {
  it("omite las concesiones que administra la plataforma", () => {
    const sql = [
      `ALTER ROLE "anon" SET "statement_timeout" TO '3s';`,
      `GRANT SET ON PARAMETER "log_min_messages" TO "supabase_realtime_admin";`,
      `GRANT "postgres" TO "cli_login_postgres" GRANTED BY "supabase_admin";`,
    ].join("\n");
    const resultado = prepararRoles(sql).split("\n");
    expect(resultado[0]).toBe(`ALTER ROLE "anon" SET "statement_timeout" TO '3s';`);
    expect(resultado[1]).toMatch(/^-- omitida/);
    expect(resultado[2]).toMatch(/^-- omitida/);
  });
});

describe("literalSeguro", () => {
  it("elige una etiqueta que no aparece en el contenido", () => {
    expect(literalSeguro('[{"name":"a"}]')).toBe('$copia$[{"name":"a"}]$copia$');
    expect(literalSeguro("x $copia$ y")).toBe("$copia_$x $copia$ y$copia_$");
  });
});
