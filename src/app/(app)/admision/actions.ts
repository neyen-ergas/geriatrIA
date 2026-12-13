"use server";

import { revalidatePath } from "next/cache";
import { requerirSesion } from "@/lib/auth";
import {
  mensajeErrorBorradoConsulta,
  mensajeErrorGestionConsulta,
  validarBorradoConsulta,
  validarGestionConsulta,
  type AccionConsulta,
} from "@/lib/gestion-consulta";
import { hoyEnArgentina } from "@/lib/primer-ingreso";
import { createClient } from "@/lib/supabase/server";

export type Resultado = { error: string | null; ok: boolean };

export async function cambiarEstado(
  _previo: Resultado,
  formData: FormData,
): Promise<Resultado> {
  await requerirSesion("operational.write");
  return guardarCambio("change_state", formData);
}

export async function agendarVisita(
  _previo: Resultado,
  formData: FormData,
): Promise<Resultado> {
  await requerirSesion("operational.write");
  return guardarCambio("schedule_visit", formData);
}

export async function cancelarVisita(
  _previo: Resultado,
  formData: FormData,
): Promise<Resultado> {
  await requerirSesion("operational.write");
  return guardarCambio("cancel_visit", formData);
}

export async function guardarNotas(
  _previo: Resultado,
  formData: FormData,
): Promise<Resultado> {
  await requerirSesion("operational.write");
  return guardarCambio("save_notes", formData);
}

/** Borra para siempre una consulta cargada por error. Solo Administrador. */
export async function borrarConsulta(
  _previo: Resultado,
  formData: FormData,
): Promise<Resultado> {
  await requerirSesion("administration");
  const validacion = validarBorradoConsulta(formData);
  if (!validacion.ok) return { ok: false, error: validacion.error };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("delete_consulta", validacion.datos);
    if (error || !data) return { ok: false, error: mensajeErrorBorradoConsulta(error) };
  } catch (error) {
    return { ok: false, error: mensajeErrorBorradoConsulta(error) };
  }

  revalidatePath("/");
  revalidatePath("/admision");
  revalidatePath("/admision/agenda");
  return { ok: true, error: null };
}

async function guardarCambio(
  accion: AccionConsulta,
  formData: FormData,
): Promise<Resultado> {
  const validacion = validarGestionConsulta(accion, formData, hoyEnArgentina());
  if (!validacion.ok) return { ok: false, error: validacion.error };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("update_consulta", validacion.datos);
    if (error || !data) {
      return { ok: false, error: mensajeErrorGestionConsulta(error) };
    }
  } catch (error) {
    // Una respuesta perdida no prueba que la escritura haya fallado.
    // Pedir recargar evita repetir a ciegas una operación ya confirmada.
    return { ok: false, error: mensajeErrorGestionConsulta(error) };
  }

  revalidatePath("/");
  revalidatePath("/admision");
  revalidatePath("/admision/agenda");
  revalidatePath(`/admision/${validacion.datos.p_id}`);
  return { ok: true, error: null };
}
