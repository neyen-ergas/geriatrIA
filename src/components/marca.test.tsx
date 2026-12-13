import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { MarcaGeriatria } from "./marca";

it("muestra el nombre como texto y deja el dibujo fuera de los lectores de pantalla", () => {
  const html = renderToStaticMarkup(<MarcaGeriatria />);
  expect(html.replace(/<[^>]+>/g, "")).toBe("geriatrIA");
  expect(html).toContain('aria-hidden="true"');
});

it("achica el «IA» a la altura de x en las dos versiones", () => {
  for (const compacta of [false, true]) {
    const html = renderToStaticMarkup(<MarcaGeriatria compacta={compacta} />);
    expect(html).toMatch(/<span class="[^"]*text-\[0\.75em\][^"]*">IA<\/span>/);
  }
  expect(renderToStaticMarkup(<MarcaGeriatria compacta />)).toContain("text-lg");
});
