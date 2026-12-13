"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useState,
  useTransition,
  type DragEvent,
} from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Phone,
  PhoneCall,
  RotateCcw,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";
import { BotonRecargar, pideRecargar } from "@/components/boton-recargar";
import { SoloAdmin, SoloGestion, usePuedeGestionar } from "@/components/permisos";
import {
  Aviso,
  BotonEnlace,
  Button,
  CLASES_ENLACE,
  Input,
  Select,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  COLUMNAS_TABLERO,
  FRANJAS,
  TRANSICIONES,
  esEstadoDirecto,
  formatearDia,
  visitaPasada,
  type Consulta,
  type Estado,
} from "@/lib/admision";
import {
  agendarVisita,
  borrarConsulta,
  cambiarEstado,
  cancelarVisita,
  type Resultado,
} from "./actions";

const INICIAL: Resultado = { error: null, ok: false };

const fechaRecibida = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

export type ColumnaTablero = { consultas: Consulta[]; total: number };

/**
 * Tablero de Admisión. Cada consulta es una tarjeta que avanza de columna con
 * los botones de la propia tarjeta; en la computadora también se puede
 * arrastrar. Agendar la visita pide día y franja en la tarjeta, y registrar el
 * ingreso abre su formulario porque crea la ficha del residente.
 */
export function TableroAdmision({
  columnas,
  porColumna,
  hoy,
}: {
  columnas: Record<Estado, ColumnaTablero>;
  porColumna: number;
  /** Fecha de Argentina (AAAA-MM-DD), calculada en el servidor. */
  hoy: string;
}): React.ReactElement {
  const router = useRouter();
  const puedeGestionar = usePuedeGestionar();
  const [arrastrada, setArrastrada] = useState<Consulta | null>(null);
  const [sobre, setSobre] = useState<Estado | null>(null);
  const [agendarId, setAgendarId] = useState<string | null>(null);
  const [errorArrastre, setErrorArrastre] = useState<string | null>(null);
  const [moviendo, iniciarMovimiento] = useTransition();

  function puedeSoltar(consulta: Consulta | null, destino: Estado): boolean {
    if (!consulta || consulta.estado === destino || consulta.ingreso_id) return false;
    if (destino === "visita_agendada") {
      return consulta.estado === "nuevo" || consulta.estado === "contactado";
    }
    if (destino === "ingreso") {
      return consulta.estado === "contactado" || consulta.estado === "visita_agendada";
    }
    return esEstadoDirecto(destino) && TRANSICIONES[consulta.estado].includes(destino);
  }

  function soltar(evento: DragEvent<HTMLElement>, destino: Estado) {
    evento.preventDefault();
    setSobre(null);
    const consulta = arrastrada;
    setArrastrada(null);
    if (!consulta || !puedeSoltar(consulta, destino)) return;
    setErrorArrastre(null);
    if (destino === "visita_agendada") {
      setAgendarId(consulta.id);
      return;
    }
    if (destino === "ingreso") {
      router.push(`/admision/${consulta.id}/ingreso`);
      return;
    }
    const datos = datosVersion(consulta);
    datos.set("estado", destino);
    iniciarMovimiento(async () => {
      const resultado = await cambiarEstado(INICIAL, datos);
      if (resultado.error) setErrorArrastre(resultado.error);
    });
  }

  const pasadas = columnas.visita_agendada.consultas.filter(consulta =>
    visitaPasada(consulta, hoy),
  ).length;

  return (
    <div className="space-y-6">
      {pasadas > 0 && (
        <Aviso
          tono="pendiente"
          titulo={
            pasadas === 1
              ? "Hay 1 visita con fecha pasada que sigue como agendada."
              : `Hay ${pasadas} visitas con fecha pasada que siguen como agendadas.`
          }
        >
          Están marcadas en la columna «Visita agendada». Si la familia vino, registrá el
          ingreso o tocá «No sigue». Si no vino, tocá «No vino» y la consulta vuelve a
          Contactadas para agendar otro día.
        </Aviso>
      )}
      {errorArrastre && (
        <Aviso
          tono="error"
          titulo={errorArrastre}
          accion={
            pideRecargar(errorArrastre) ? (
              <BotonRecargar mensaje={errorArrastre} />
            ) : undefined
          }
        />
      )}
      <div
        className={cn(
          "grid gap-4 md:grid-cols-2 xl:grid-cols-4",
          moviendo && "cursor-progress opacity-80",
        )}
      >
        {COLUMNAS_TABLERO.filter(columna => columna.estado !== "descartada").map(
          columna => {
            const { consultas, total } = columnas[columna.estado];
            const destinoValido = puedeSoltar(arrastrada, columna.estado);
            return (
              <section
                key={columna.estado}
                aria-labelledby={`columna-${columna.estado}`}
                onDragOver={evento => {
                  if (!destinoValido) return;
                  evento.preventDefault();
                  setSobre(columna.estado);
                }}
                onDragLeave={() =>
                  setSobre(actual => (actual === columna.estado ? null : actual))
                }
                onDrop={evento => soltar(evento, columna.estado)}
                className={cn(
                  "flex min-w-0 flex-col rounded-md border bg-piedra-50 p-3",
                  columna.borde,
                  sobre === columna.estado && "ring-2 ring-casona-700 ring-offset-2",
                  arrastrada &&
                    !destinoValido &&
                    arrastrada.estado !== columna.estado &&
                    "opacity-60",
                )}
              >
                <header className="px-1 pb-3">
                  <h2
                    id={`columna-${columna.estado}`}
                    className="flex items-baseline justify-between gap-2 text-lg font-bold text-piedra-950"
                  >
                    {columna.titulo}
                    <span className="tabular-nums text-base font-semibold text-piedra-600">
                      {total}
                    </span>
                  </h2>
                  <p className="text-base text-piedra-600">{columna.ayuda}</p>
                </header>
                {consultas.length === 0 ? (
                  <p className="rounded-md border border-dashed border-piedra-300 px-3 py-6 text-center text-base text-piedra-600">
                    {columna.vacia}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {consultas.map(consulta => (
                      <li
                        key={`${consulta.id}-${consulta.actualizado_en}`}
                        draggable={puedeGestionar && !consulta.ingreso_id}
                        onDragStart={evento => {
                          evento.dataTransfer.effectAllowed = "move";
                          evento.dataTransfer.setData("text/plain", consulta.id);
                          setArrastrada(consulta);
                        }}
                        onDragEnd={() => {
                          setArrastrada(null);
                          setSobre(null);
                        }}
                      >
                        <TarjetaConsulta
                          consulta={consulta}
                          hoy={hoy}
                          agendando={agendarId === consulta.id}
                          onAgendar={abierto =>
                            setAgendarId(abierto ? consulta.id : null)
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
                {total > consultas.length && (
                  <p className="mt-3 px-1 text-base text-piedra-600">
                    Se ven las primeras {porColumna} de {total}. Buscá por nombre o
                    teléfono para encontrar las demás.
                  </p>
                )}
              </section>
            );
          },
        )}
      </div>
      <Descartadas columna={columnas.descartada} hoy={hoy} />
    </div>
  );
}

function Descartadas({ columna, hoy }: { columna: ColumnaTablero; hoy: string }) {
  if (columna.total === 0) return null;
  return (
    <details className="rounded-md border border-piedra-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-3 text-base font-semibold text-piedra-800">
        Descartadas
        <span className="tabular-nums font-normal text-piedra-600">{columna.total}</span>
        <span className="font-normal text-piedra-600">
          · No siguieron adelante. Podés reabrirlas o borrarlas.
        </span>
      </summary>
      <ul className="grid gap-3 border-t border-piedra-200 p-3 md:grid-cols-2 xl:grid-cols-4">
        {columna.consultas.map(consulta => (
          <li key={`${consulta.id}-${consulta.actualizado_en}`}>
            <TarjetaConsulta
              consulta={consulta}
              hoy={hoy}
              agendando={false}
              onAgendar={() => {}}
            />
          </li>
        ))}
      </ul>
    </details>
  );
}

function TarjetaConsulta({
  consulta,
  hoy: hoyServidor,
  agendando,
  onAgendar,
}: {
  consulta: Consulta;
  hoy: string;
  agendando: boolean;
  onAgendar: (abierto: boolean) => void;
}) {
  const [resEstado, enviarEstado, cambiando] = useActionState(cambiarEstado, INICIAL);
  const [resAgenda, enviarAgenda, guardandoAgenda] = useActionState(
    agendarVisita,
    INICIAL,
  );
  const [resBorrar, enviarBorrar, borrando] = useActionState(borrarConsulta, INICIAL);
  const [resCancelar, enviarCancelar, cancelando] = useActionState(
    cancelarVisita,
    INICIAL,
  );
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [hoy, setHoy] = useState(hoyServidor);
  useEffect(() => {
    setHoy(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
      }).format(new Date()),
    );
  }, []);

  const { estado } = consulta;
  const convertida = Boolean(consulta.ingreso_id);
  const ocupado = cambiando || guardandoAgenda || borrando || cancelando;
  const error =
    resEstado.error ?? resAgenda.error ?? resBorrar.error ?? resCancelar.error;
  // Se usa la fecha del servidor para que el aviso coincida con el de arriba.
  const pasada = visitaPasada(consulta, hoyServidor);
  const telefono = consulta.telefono.replace(/[^+\d]/g, "");

  return (
    <article
      className={cn(
        "rounded-md border border-piedra-200 bg-white p-3.5 shadow-sm",
        ocupado && "opacity-70",
      )}
      aria-busy={ocupado || undefined}
    >
      <Link
        href={`/admision/${consulta.id}`}
        className="block break-words rounded-sm text-lg font-bold leading-snug text-piedra-950 hover:text-casona-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
      >
        {consulta.nombre}
      </Link>
      <p className="mt-0.5 text-base text-piedra-600">
        {fechaRecibida.format(new Date(consulta.creado_en))}
        {consulta.origen === "telefono"
          ? " · Llamó"
          : consulta.origen === "presencial"
            ? " · Vino en persona"
            : " · Escribió por la web"}
      </p>

      {estado === "visita_agendada" &&
        consulta.visita_fecha &&
        consulta.visita_franja &&
        (pasada ? (
          <p className="mt-2 flex items-start gap-1.5 rounded-md border border-oxido-200 bg-oxido-50 px-2.5 py-2 text-base font-semibold text-oxido-900">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-oxido-700"
              aria-hidden="true"
            />
            <span>
              La visita era el {formatearDia(consulta.visita_fecha)} ·{" "}
              {FRANJAS[consulta.visita_franja].split(" (")[0]}. ¿Vino?
            </span>
          </p>
        ) : (
          <p className="mt-2 flex items-start gap-1.5 text-base font-semibold text-casona-900">
            <CalendarCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-casona-700"
              aria-hidden="true"
            />
            <span>
              {formatearDia(consulta.visita_fecha)} ·{" "}
              {FRANJAS[consulta.visita_franja].split(" (")[0]}
            </span>
          </p>
        ))}

      {consulta.mensaje && (
        <p className="mt-2 line-clamp-2 text-base text-piedra-800">{consulta.mensaje}</p>
      )}

      <div className="mt-3 flex flex-col gap-2">
        {(estado === "nuevo" || estado === "contactado") && (
          <a
            href={`tel:${telefono}`}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 text-base font-semibold transition-colors",
              estado === "nuevo"
                ? "border-casona-800 bg-casona-700 text-white hover:bg-casona-800"
                : "border-piedra-300 bg-white text-piedra-900 hover:bg-piedra-50",
            )}
          >
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{consulta.telefono}</span>
          </a>
        )}

        <SoloGestion>
          {estado === "nuevo" && (
            <MoverA consulta={consulta} destino="contactado" enviar={enviarEstado}>
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              Ya hablamos
            </MoverA>
          )}

          {pasada && !convertida && (
            <>
              <BotonEnlace href={`/admision/${consulta.id}/ingreso`}>
                <UserPlus className="h-5 w-5" aria-hidden="true" />
                Vino: registrar ingreso
              </BotonEnlace>
              <form action={enviarCancelar}>
                <Version consulta={consulta} />
                <Button type="submit" variant="outline" className="w-full">
                  <CalendarX className="h-5 w-5" aria-hidden="true" />
                  {cancelando ? "Guardando…" : "No vino"}
                </Button>
              </form>
            </>
          )}

          {(estado === "contactado" || estado === "visita_agendada") && !agendando && (
            <Button
              type="button"
              variant={estado === "contactado" ? "primary" : "outline"}
              onClick={() => onAgendar(true)}
              disabled={ocupado}
            >
              {estado === "contactado" ? (
                <>
                  <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                  Agendar visita
                </>
              ) : (
                <>
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                  Cambiar el día
                </>
              )}
            </Button>
          )}

          {agendando && (
            <form
              action={enviarAgenda}
              className="space-y-2 rounded-md border border-casona-200 bg-casona-50 p-3"
            >
              <Version consulta={consulta} />
              <fieldset disabled={guardandoAgenda} className="space-y-2">
                <legend className="text-base font-semibold text-piedra-900">
                  ¿Cuándo viene a conocer la casa?
                </legend>
                <label className="block text-base text-piedra-800">
                  Día
                  <Input
                    type="date"
                    name="visita_fecha"
                    min={hoy || undefined}
                    defaultValue={consulta.visita_fecha ?? ""}
                    required
                    className="mt-1"
                  />
                </label>
                <label className="block text-base text-piedra-800">
                  Horario
                  <Select
                    name="visita_franja"
                    defaultValue={consulta.visita_franja ?? "manana"}
                    className="mt-1"
                  >
                    {Object.entries(FRANJAS).map(([valor, etiqueta]) => (
                      <option key={valor} value={valor}>
                        {etiqueta}
                      </option>
                    ))}
                  </Select>
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" className="grow">
                    {guardandoAgenda ? "Guardando…" : "Guardar visita"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => onAgendar(false)}>
                    Cancelar
                  </Button>
                </div>
              </fieldset>
            </form>
          )}

          {estado === "visita_agendada" && !pasada && !convertida && (
            <BotonEnlace href={`/admision/${consulta.id}/ingreso`}>
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              Registrar ingreso
            </BotonEnlace>
          )}

          {estado === "contactado" && !convertida && !agendando && (
            <BotonEnlace href={`/admision/${consulta.id}/ingreso`} variant="outline">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              Registrar ingreso sin visita
            </BotonEnlace>
          )}

          {estado === "ingreso" && !convertida && (
            <MoverA consulta={consulta} destino="contactado" enviar={enviarEstado}>
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              Volver a «Ya hablamos»
            </MoverA>
          )}

          {estado === "descartada" && (
            <MoverA consulta={consulta} destino="nuevo" enviar={enviarEstado}>
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              Reabrir
            </MoverA>
          )}

          {estado !== "ingreso" && estado !== "descartada" && (
            <MoverA
              consulta={consulta}
              destino="descartada"
              enviar={enviarEstado}
              variante="discreta"
            >
              <XCircle className="h-5 w-5" aria-hidden="true" />
              No sigue
            </MoverA>
          )}
        </SoloGestion>

        {convertida && (
          <Link
            href={`/contabilidad/${consulta.ingreso_id}`}
            className={cn(CLASES_ENLACE, "inline-flex min-h-11 items-center gap-1.5")}
          >
            Ver su cuenta
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        )}

        {!convertida && (
          <SoloAdmin>
            {confirmarBorrado ? (
              <form
                action={enviarBorrar}
                className="space-y-2 rounded-md border border-oxido-200 bg-oxido-50 p-3"
              >
                <Version consulta={consulta} />
                <p className="text-base font-semibold text-oxido-900">
                  ¿Borrar esta consulta para siempre? No se puede deshacer.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    variant="danger"
                    disabled={borrando}
                    className="grow"
                  >
                    {borrando ? "Borrando…" : "Sí, borrar"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={borrando}
                    onClick={() => setConfirmarBorrado(false)}
                  >
                    No
                  </Button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmarBorrado(true)}
                disabled={ocupado}
                className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-md px-2 text-base font-semibold text-oxido-800 hover:bg-oxido-50 hover:text-oxido-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
                Borrar
              </button>
            )}
          </SoloAdmin>
        )}
      </div>

      {error && (
        <div className="mt-3">
          <Aviso tono="error" titulo={error}>
            {pideRecargar(error) && <BotonRecargar mensaje={error} />}
          </Aviso>
        </div>
      )}
    </article>
  );
}

function MoverA({
  consulta,
  destino,
  enviar,
  variante = "normal",
  children,
}: {
  consulta: Consulta;
  destino: Estado;
  enviar: (datos: FormData) => void;
  variante?: "normal" | "discreta";
  children: React.ReactNode;
}) {
  return (
    <form action={enviar}>
      <Version consulta={consulta} />
      <input type="hidden" name="estado" value={destino} />
      {variante === "discreta" ? (
        <button
          type="submit"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-base font-semibold text-piedra-700 hover:bg-piedra-100 hover:text-piedra-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-casona-700"
        >
          {children}
        </button>
      ) : (
        <Button type="submit" variant="outline" className="w-full">
          {children}
        </Button>
      )}
    </form>
  );
}

function Version({ consulta }: { consulta: Consulta }) {
  return (
    <>
      <input type="hidden" name="id" value={consulta.id} />
      <input type="hidden" name="estado_esperado" value={consulta.estado} />
      <input type="hidden" name="actualizado_en" value={consulta.actualizado_en} />
    </>
  );
}

function datosVersion(consulta: Consulta): FormData {
  const datos = new FormData();
  datos.set("id", consulta.id);
  datos.set("estado_esperado", consulta.estado);
  datos.set("actualizado_en", consulta.actualizado_en);
  return datos;
}
