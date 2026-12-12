"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { usePuedeAdministrar, usePuedeGestionar } from "@/components/permisos";
import { CLASES_ENLACE, clasesBoton } from "@/components/ui";

export const CLAVE_PRIMEROS_PASOS = "geriatria:primeros-pasos-oculto";

type Paso = { href: string; titulo: string; detalle: string };

export function pasosPara(admin: boolean, gestion: boolean): Paso[] {
  const pasos: Paso[] = [];
  if (admin) {
    pasos.push({
      href: "/accesos",
      titulo: "Dale acceso a tu equipo",
      detalle: "Cada persona entra con su correo y ve solo lo que le corresponde.",
    });
  }
  if (gestion) {
    pasos.push(
      {
        href: "/admision/nueva",
        titulo: "Registrá una consulta",
        detalle: "Cuando llama una familia interesada en la residencia.",
      },
      {
        href: "/residentes/nuevo",
        titulo: "Registrá un ingreso",
        detalle: "Cuando una persona empieza a vivir acá. Abre su cuenta de pagos.",
      },
    );
  }
  pasos.push({
    href: "/ayuda",
    titulo: "Mirá la ayuda",
    detalle: "Qué significa cada palabra y respuestas a dudas comunes.",
  });
  return pasos;
}

/**
 * Guía para quien recién empieza. Se oculta por navegador y se puede volver a
 * mostrar desde Ayuda. Empieza oculta para no parpadear antes de leer la preferencia.
 */
export function PrimerosPasos() {
  const admin = usePuedeAdministrar();
  const gestion = usePuedeGestionar();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      setVisible(localStorage.getItem(CLAVE_PRIMEROS_PASOS) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);
  if (!visible) return null;
  const ocultar = () => {
    try {
      localStorage.setItem(CLAVE_PRIMEROS_PASOS, "1");
    } catch {
      // Sin almacenamiento disponible, se oculta solo por esta visita.
    }
    setVisible(false);
  };
  return (
    <section
      aria-labelledby="primeros-pasos-titulo"
      className="rounded-md border border-casona-300 bg-casona-50 p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="primeros-pasos-titulo" className="text-xl font-bold text-casona-950">
            Primeros pasos
          </h2>
          <p className="mt-1 text-base text-casona-900">
            Si es tu primera vez en geriatrIA, empezá por acá.
          </p>
        </div>
        <button
          type="button"
          onClick={ocultar}
          aria-label="Ocultar primeros pasos"
          className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-base font-semibold text-casona-900 hover:bg-casona-100 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none"
        >
          <X className="h-5 w-5 shrink-0" aria-hidden="true" />
          Ocultar
        </button>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {pasosPara(admin, gestion).map((paso, indice) => (
          <li key={paso.href}>
            <Link
              href={paso.href}
              className="group flex min-h-16 items-center gap-3 rounded-md border border-casona-200 bg-white p-3 hover:border-casona-300 focus-visible:ring-2 focus-visible:ring-casona-700 focus-visible:outline-none sm:p-4"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-casona-800 text-base font-bold text-white tabular-nums"
              >
                {indice + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold break-words text-piedra-950 group-hover:underline">
                  {paso.titulo}
                </span>
                <span className="block text-base text-piedra-700">{paso.detalle}</span>
              </span>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-casona-800"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Botón de Ayuda para volver a mostrar la guía en Inicio. */
export function MostrarPrimerosPasos() {
  const [listo, setListo] = useState(false);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.removeItem(CLAVE_PRIMEROS_PASOS);
          } catch {
            // Sin almacenamiento, la guía ya se muestra siempre.
          }
          setListo(true);
        }}
        className={clasesBoton("outline", "md", "w-full py-2 sm:w-auto")}
      >
        Mostrar los primeros pasos en Inicio
      </button>
      {listo && (
        <p role="status" className="text-base text-casona-800">
          Listo. Los vas a ver al volver a{" "}
          <Link href="/" className={CLASES_ENLACE}>
            Inicio
          </Link>
          .
        </p>
      )}
    </div>
  );
}
