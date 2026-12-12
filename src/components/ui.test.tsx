import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Info } from "lucide-react";
import {
  Aviso,
  BotonEnlace,
  Button,
  clasesBoton,
  EnlaceVolver,
  EstadoVacio,
  Input,
  Select,
  Textarea,
} from "./ui";

it("renderiza Button con clases de foco visible de alto contraste", () => {
  const html = renderToStaticMarkup(<Button>Acción</Button>);
  expect(html).toContain("focus-visible:ring-2");
  expect(html).toContain("focus-visible:ring-casona-700");
  expect(html).toContain("focus-visible:ring-offset-2");
});

it("renderiza Input con clases de foco visible accesibles", () => {
  const html = renderToStaticMarkup(<Input id="campo" name="campo" />);
  expect(html).toContain("focus-visible:ring-2");
  expect(html).toContain("focus-visible:ring-casona-600/40");
});

it("renderiza Textarea con clases de foco visible accesibles", () => {
  const html = renderToStaticMarkup(<Textarea id="notas" name="notas" />);
  expect(html).toContain("focus-visible:ring-2");
  expect(html).toContain("focus-visible:ring-casona-600/40");
});

it("renderiza Select accesible con opciones y clases de foco", () => {
  const html = renderToStaticMarkup(
    <Select id="opciones" name="opciones">
      <option value="1">Opción 1</option>
      <option value="2">Opción 2</option>
    </Select>,
  );
  expect(html).toContain("<select");
  expect(html).toContain("focus-visible:ring-2");
  expect(html).toContain("focus-visible:ring-casona-600/40");
  expect(html).toContain("Opción 1");
});

it("botones y campos ofrecen un objetivo táctil de al menos 44px", () => {
  for (const html of [
    renderToStaticMarkup(<Button>Acción</Button>),
    renderToStaticMarkup(<Input id="campo" />),
    renderToStaticMarkup(<Select id="opciones" />),
  ])
    expect(html).toContain("min-h-11");
});

it("Aviso de error se anuncia como alerta y los demás como estado", () => {
  const error = renderToStaticMarkup(<Aviso tono="error" titulo="No se pudo guardar" />);
  expect(error).toContain('role="alert"');
  expect(error).toContain("No se pudo guardar");
  const exito = renderToStaticMarkup(
    <Aviso tono="exito" titulo="Guardado">
      Listo
    </Aviso>,
  );
  expect(exito).toContain('role="status"');
  expect(exito).toContain("text-base");
});

it("Aviso respeta un role e id propios", () => {
  const html = renderToStaticMarkup(
    <Aviso tono="pendiente" titulo="Revisá" id="aviso-x" role="alert" />,
  );
  expect(html).toContain('id="aviso-x"');
  expect(html).toContain('role="alert"');
});

it("EstadoVacio muestra título, explicación y acción", () => {
  const html = renderToStaticMarkup(
    <EstadoVacio icono={Info} titulo="Sin datos" accion={<a href="/x">Agregar</a>}>
      Todavía no hay nada.
    </EstadoVacio>,
  );
  expect(html).toContain("Sin datos");
  expect(html).toContain("Todavía no hay nada.");
  expect(html).toContain("Agregar");
});

it("enlaces con forma de botón y volver miden al menos 44px", () => {
  expect(renderToStaticMarkup(<BotonEnlace href="/">Ir</BotonEnlace>)).toContain(
    "min-h-11",
  );
  expect(renderToStaticMarkup(<EnlaceVolver href="/">Volver</EnlaceVolver>)).toContain(
    "min-h-11",
  );
  expect(clasesBoton("outline", "lg")).toContain("min-h-12");
});
