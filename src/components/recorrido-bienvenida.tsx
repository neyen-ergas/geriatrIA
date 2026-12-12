"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { PASOS_RECORRIDO } from "@/lib/bienvenida";
import { cn } from "@/lib/utils";

/**
 * Recorrido de cuatro tarjetas que se abre una sola vez, al entrar desde el
 * último paso de la bienvenida (`/?bienvenida=1`). Al cerrarlo se limpia la
 * dirección para que no vuelva a aparecer al recargar.
 */
export function RecorridoBienvenida({
  abrir,
}: {
  abrir: boolean;
}): React.ReactElement | null {
  const [abierto, setAbierto] = useState(abrir);
  const [indice, setIndice] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);

  const cerrar = useCallback(() => {
    setAbierto(false);
    // Saca ?bienvenida=1 sin volver a pedir Inicio al servidor.
    window.history.replaceState(null, "", "/");
  }, []);

  useEffect(() => {
    if (abierto) titulo.current?.focus();
  }, [abierto, indice]);

  useEffect(() => {
    if (!abierto) return;
    const alApretar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", alApretar);
    return () => window.removeEventListener("keydown", alApretar);
  }, [abierto, cerrar]);

  if (!abierto) return null;

  const paso = PASOS_RECORRIDO[indice];
  const ultimo = indice === PASOS_RECORRIDO.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recorrido-titulo"
      aria-describedby="recorrido-texto"
      className="fixed inset-0 z-50 flex items-end justify-center bg-piedra-950/60 p-3 sm:items-center sm:p-6"
    >
      <div className="w-full max-w-lg rounded-md border border-piedra-200 bg-white p-6 sm:p-8">
        <p className="text-lg font-semibold text-casona-800">
          {indice + 1} de {PASOS_RECORRIDO.length}
        </p>
        <h2
          id="recorrido-titulo"
          ref={titulo}
          tabIndex={-1}
          className="mt-2 text-3xl font-bold text-piedra-950 outline-none"
        >
          {paso.titulo}
        </h2>
        <p id="recorrido-texto" className="mt-3 text-xl text-piedra-800">
          {paso.texto}
        </p>
        <ol className="mt-6 flex gap-2" aria-hidden="true">
          {PASOS_RECORRIDO.map((otro, posicion) => (
            <li
              key={otro.titulo}
              className={cn(
                "h-2.5 flex-1 rounded-full",
                posicion <= indice ? "bg-casona-700" : "bg-piedra-300",
              )}
            />
          ))}
        </ol>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button type="button" variant="ghost" size="lg" onClick={cerrar}>
            {ultimo ? "Cerrar" : "Saltar"}
          </Button>
          <Button
            type="button"
            size="lg"
            className="min-h-14 text-xl sm:min-w-44"
            onClick={() => (ultimo ? cerrar() : setIndice(indice + 1))}
          >
            {ultimo ? "Empezar a usar" : "Siguiente"}
          </Button>
        </div>
      </div>
    </div>
  );
}
