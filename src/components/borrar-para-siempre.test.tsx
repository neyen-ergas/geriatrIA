import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { BorrarParaSiempre } from "./borrar-para-siempre";

it("primero muestra solo el botón; la pregunta aparece al tocarlo", () => {
  const html = renderToStaticMarkup(
    <BorrarParaSiempre accion={vi.fn()} pregunta="¿Borrar la prueba?" />,
  );
  expect(html).toContain("Borrar para siempre");
  expect(html).not.toContain("¿Borrar la prueba?");
  expect(html).not.toContain("Sí, borrar");
});
