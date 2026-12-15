"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirSesion } from "@/lib/auth";
import { mensajeErrorEstadia } from "@/lib/errores-estadias";
import {
  leerValoresBaja,
  validarBajaResidente,
  type EstadoBajaResidente,
} from "@/lib/baja-residente";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { createClient } from "@/lib/supabase/server";

export type DatosBajaParaCorregir = {
  admissionId: string;
  admittedAt: string;
  version: string;
};

export type EstadoDeshacerBaja = { mensaje: string | null };

const BAJA_CAMBIADA =
  "La baja cambió desde que abriste esta página. Recargala y revisala antes de guardar.";

function revalidarResidentes(): void {
  revalidatePath("/");
  revalidatePath("/residentes");
  revalidatePath("/contabilidad");
}

/** Corrige la fecha o el motivo de una baja ya registrada. */
export async function corregirBaja(
  baja: DatosBajaParaCorregir,
  _estadoAnterior: EstadoBajaResidente,
  formData: FormData,
): Promise<EstadoBajaResidente> {
  await requerirSesion("operational.write");

  const valores = leerValoresBaja(formData);
  const validacion = validarBajaResidente(formData, baja.admittedAt, hoyEnArgentina());
  if (!validacion.ok) {
    return {
      errores: validacion.errores,
      mensaje: "Revisá los campos marcados antes de continuar.",
      valores,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admissions")
    .update({
      discharged_at: validacion.datos.discharged_at,
      discharge_reason: validacion.datos.discharge_reason,
    })
    .eq("id", baja.admissionId)
    .eq("updated_at", baja.version)
    .not("discharged_at", "is", null)
    .select("id")
    .maybeSingle();

  if (error) {
    const mensaje = mensajeErrorEstadia(error);
    if (mensaje) return { errores: {}, mensaje, valores };
    console.error("No se pudo corregir la baja", { code: error.code });
    return {
      errores: {},
      mensaje: "No pudimos guardar la corrección. Intentá nuevamente.",
      valores,
    };
  }
  if (!data) return { errores: {}, mensaje: BAJA_CAMBIADA, valores };

  revalidarResidentes();
  redirect("/residentes?estado=bajas&corregida=1");
}

/**
 * Reabre la estadía: vuelve a estar activa como si la baja no hubiera existido.
 * La base impide que la persona quede con dos estadías activas o superpuestas.
 */
export async function deshacerBaja(
  baja: DatosBajaParaCorregir,
  _estadoAnterior: EstadoDeshacerBaja,
  _formData: FormData,
): Promise<EstadoDeshacerBaja> {
  await requerirSesion("operational.write");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admissions")
    .update({ discharged_at: null, discharge_reason: null })
    .eq("id", baja.admissionId)
    .eq("updated_at", baja.version)
    .not("discharged_at", "is", null)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return {
        mensaje:
          "Esta persona ya tiene otra estadía activa. Dale de baja esa antes de reabrir esta.",
      };
    }
    if (error.code === "23P01") {
      return {
        mensaje:
          "Esta persona tiene una estadía posterior. Solo se puede reabrir la última.",
      };
    }
    const mensaje = mensajeErrorEstadia(error);
    if (mensaje) return { mensaje };
    console.error("No se pudo deshacer la baja", { code: error.code });
    return { mensaje: "No pudimos deshacer la baja. Intentá nuevamente." };
  }
  if (!data) return { mensaje: BAJA_CAMBIADA };

  revalidarResidentes();
  redirect("/residentes?reabierta=1");
}
