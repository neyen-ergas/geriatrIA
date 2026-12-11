"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cerrarPorInactividad } from "@/app/login/actions";
import {
  CLAVE_ULTIMA_ACTIVIDAD,
  etapaInactividad,
  leerUltimaActividad,
  minutosParaCierre,
  type EtapaInactividad,
} from "@/lib/inactividad";

const EVENTOS = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
const REVISAR_CADA_MS = 15_000;

function leer(): number {
  const ahora = Date.now();
  try {
    return leerUltimaActividad(localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD), ahora);
  } catch {
    return ahora;
  }
}

/**
 * Cierra la sesión tras 30 minutos sin uso, con aviso a los 25. La actividad se
 * comparte entre pestañas para no cerrar una mientras se trabaja en otra.
 */
export function CierreInactividad() {
  const [etapa, setEtapa] = useState<EtapaInactividad>("activa");
  const [minutos, setMinutos] = useState(5);
  const etapaActual = useRef<EtapaInactividad>("activa");
  const ultima = useRef(0);
  const cerrando = useRef(false);

  const cambiarEtapa = useCallback((nueva: EtapaInactividad) => {
    etapaActual.current = nueva;
    setEtapa(nueva);
  }, []);

  const registrar = useCallback(
    (forzar = false) => {
      const ahora = Date.now();
      // Escribir en cada tecla es innecesario: alcanza con una vez cada 15 segundos.
      if (
        !forzar &&
        etapaActual.current === "activa" &&
        ahora - ultima.current < REVISAR_CADA_MS
      )
        return;
      ultima.current = ahora;
      try {
        localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(ahora));
      } catch {
        // Sin almacenamiento, la cuenta sigue en esta pestaña.
      }
      cambiarEtapa("activa");
    },
    [cambiarEtapa],
  );

  useEffect(() => {
    registrar(true);
    const alActuar = () => registrar();
    const revisar = () => {
      const ahora = Date.now();
      const desde = Math.max(leer(), ultima.current);
      const nueva = etapaInactividad(ahora, desde);
      setMinutos(minutosParaCierre(ahora, desde));
      cambiarEtapa(nueva);
      if (nueva === "cierre" && !cerrando.current) {
        cerrando.current = true;
        void cerrarPorInactividad();
      }
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") revisar();
    };
    for (const evento of EVENTOS)
      window.addEventListener(evento, alActuar, { passive: true });
    document.addEventListener("visibilitychange", alVolver);
    const intervalo = window.setInterval(revisar, REVISAR_CADA_MS);
    return () => {
      for (const evento of EVENTOS) window.removeEventListener(evento, alActuar);
      document.removeEventListener("visibilitychange", alVolver);
      window.clearInterval(intervalo);
    };
  }, [registrar, cambiarEtapa]);

  if (etapa !== "aviso") return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-piedra-950/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="inactividad-titulo"
        aria-describedby="inactividad-texto"
        className="w-full max-w-md rounded-md bg-white p-6 shadow-xl"
      >
        <h2 id="inactividad-titulo" className="text-xl font-bold text-piedra-950">
          ¿Seguís ahí?
        </h2>
        <p id="inactividad-texto" className="mt-2 text-base text-piedra-700">
          Por seguridad, cerramos la sesión en {minutos}{" "}
          {minutos === 1 ? "minuto" : "minutos"} si no hay actividad. Lo que ya guardaste
          no se pierde.
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => registrar(true)}
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-md border border-casona-800 bg-casona-700 px-5 text-base font-bold text-white hover:bg-casona-800"
        >
          Sigo acá
        </button>
      </div>
    </div>
  );
}
