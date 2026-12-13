import * as React from "react";
import { renderConPermisos as render } from "@/test/render-con-permisos";
import { expect, it, vi } from "vitest";
import type { Consulta, Estado } from "@/lib/admision";
import { TableroAdmision, type ColumnaTablero } from "./tablero";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("./actions", () => ({
  agendarVisita: vi.fn(),
  borrarConsulta: vi.fn(),
  cambiarEstado: vi.fn(),
}));

const BASE: Consulta = {
  id: "c-nueva",
  creado_en: "2026-12-01T12:00:00Z",
  actualizado_en: "2026-12-01T12:00:00Z",
  nombre: "Familia ficticia",
  telefono: "11 0000-0000",
  momento_llamado: "manana",
  mensaje: null,
  origen: "telefono",
  estado: "nuevo",
  notas_internas: null,
  visita_fecha: null,
  visita_franja: null,
};

function tablero(consultas: Consulta[]): Record<Estado, ColumnaTablero> {
  const columnas = {} as Record<Estado, ColumnaTablero>;
  for (const estado of [
    "nuevo",
    "contactado",
    "visita_agendada",
    "ingreso",
    "descartada",
  ] as const) {
    const propias = consultas.filter(c => c.estado === estado);
    columnas[estado] = { consultas: propias, total: propias.length };
  }
  return columnas;
}

const TODAS: Consulta[] = [
  BASE,
  { ...BASE, id: "c-contactada", estado: "contactado", nombre: "Ya hablamos ficticia" },
  {
    ...BASE,
    id: "c-visita",
    estado: "visita_agendada",
    visita_fecha: "2026-12-20",
    visita_franja: "tarde",
  },
  { ...BASE, id: "c-ingreso", estado: "ingreso", ingreso_id: "estadia" },
  { ...BASE, id: "c-descartada", estado: "descartada" },
];

it("muestra una columna por etapa y las descartadas aparte", () => {
  const html = render(<TableroAdmision columnas={tablero(TODAS)} porColumna={40} />);
  for (const titulo of ["Nuevas", "Contactadas", "Visita agendada", "Ingresaron"]) {
    expect(html).toContain(titulo);
  }
  expect(html).toContain("<details");
  expect(html).toContain("Descartadas");
});

it("cada tarjeta ofrece el paso siguiente sin entrar a la consulta", () => {
  const html = render(<TableroAdmision columnas={tablero(TODAS)} porColumna={40} />);
  expect(html).toContain("Ya hablamos");
  expect(html).toContain('name="estado" value="contactado"');
  expect(html).toContain("Agendar visita");
  expect(html).toContain('href="/admision/c-visita/ingreso"');
  expect(html).toContain("Reabrir");
  expect(html).toContain('href="tel:1100000000"');
});

it("el Administrador puede borrar, salvo una consulta que ya ingresó", () => {
  const html = render(<TableroAdmision columnas={tablero(TODAS)} porColumna={40} />);
  // Cuatro tarjetas sin ingreso vinculado ofrecen borrar; la que ingresó no.
  expect(html.match(/>Borrar</g)).toHaveLength(4);
  expect(html).toContain('href="/contabilidad/estadia"');
});

it("Gestión mueve tarjetas pero no borra", () => {
  const html = render(
    <TableroAdmision columnas={tablero(TODAS)} porColumna={40} />,
    "management",
  );
  expect(html).toContain("Ya hablamos");
  expect(html).not.toContain(">Borrar<");
});

it("Solo lectura ve el tablero sin botones que cambien datos", () => {
  const html = render(
    <TableroAdmision columnas={tablero(TODAS)} porColumna={40} />,
    "readonly",
  );
  expect(html).toContain("Familia ficticia");
  expect(html).not.toContain('name="estado"');
  expect(html).not.toContain(">Borrar<");
  expect(html).not.toContain('draggable="true"');
});

it("avisa cuando una columna tiene más tarjetas de las que entran", () => {
  const columnas = tablero([BASE]);
  columnas.nuevo.total = 55;
  const html = render(<TableroAdmision columnas={columnas} porColumna={40} />);
  expect(html).toContain("Se ven las primeras 40 de 55");
});
