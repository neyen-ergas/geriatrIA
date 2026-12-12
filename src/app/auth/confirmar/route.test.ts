import { expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

const TOKEN = "ab12".repeat(14);

it("un enlace viejo pasa a la bienvenida sin gastar el token", () => {
  const respuesta = GET(
    new NextRequest(
      `https://residencia.test/auth/confirmar?token_hash=${TOKEN}&type=invite&next=https://ajeno.test`,
    ),
  );
  expect(respuesta.headers.get("location")).toBe(
    `https://residencia.test/bienvenida?token_hash=${TOKEN}&type=invite`,
  );
  expect(respuesta.headers.get("cache-control")).toContain("no-store");
  expect(respuesta.headers.get("referrer-policy")).toBe("no-referrer");
});

it.each([
  ["sin token", "type=invite"],
  ["otro tipo", `token_hash=${TOKEN}&type=email_change`],
  ["sin tipo", `token_hash=${TOKEN}`],
  ["token raro", "token_hash=x%26type%3Drecovery&type=invite"],
])("con %s explica que el enlace ya no sirve", (_caso, consulta) => {
  const respuesta = GET(
    new NextRequest(`https://residencia.test/auth/confirmar?${consulta}`),
  );
  expect(respuesta.headers.get("location")).toBe(
    "https://residencia.test/bienvenida/vencido",
  );
});
