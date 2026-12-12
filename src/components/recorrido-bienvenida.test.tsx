import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PASOS_RECORRIDO } from "@/lib/bienvenida";
import { RecorridoBienvenida } from "./recorrido-bienvenida";

it("al llegar desde la bienvenida abre el primer paso como diálogo", () => {
  const html = renderToStaticMarkup(<RecorridoBienvenida abrir />);
  expect(html).toContain('role="dialog"');
  expect(html).toContain('aria-modal="true"');
  expect(html).toContain(PASOS_RECORRIDO[0].titulo);
  expect(html).toContain(`1 de ${PASOS_RECORRIDO.length}`);
  expect(html).toContain("Siguiente");
  expect(html).toContain("Saltar");
});

it("en una visita común no muestra nada", () => {
  expect(renderToStaticMarkup(<RecorridoBienvenida abrir={false} />)).toBe("");
});
