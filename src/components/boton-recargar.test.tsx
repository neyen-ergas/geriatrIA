import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BotonRecargar, pideRecargar } from "./boton-recargar";

it.each([
  "Recargá la grilla antes de asignar el turno.",
  "Este acceso cambió. Volvé a cargar la página antes de guardar.",
  "La ficha cambió. Volvé a cargarla antes de guardar.",
  "La consulta no es válida. Recargá la página.",
  "Revisá tus permisos y volvé a cargar la ficha.",
])("detecta el pedido de recargar en %j", mensaje => {
  expect(pideRecargar(mensaje)).toBe(true);
  expect(renderToStaticMarkup(<BotonRecargar mensaje={mensaje} />)).toContain(
    "Volver a cargar la página",
  );
});

it.each([null, undefined, "", "Escribí un correo válido.", 40001])(
  "no muestra nada para %j",
  mensaje => {
    expect(pideRecargar(mensaje)).toBe(false);
    expect(renderToStaticMarkup(<BotonRecargar mensaje={mensaje} />)).toBe("");
  },
);
