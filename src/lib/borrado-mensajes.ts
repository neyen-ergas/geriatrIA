/** Mensajes claros para cada motivo por el que algo no se puede borrar para siempre. */

/** Mensaje claro para cada motivo por el que una cuenta no se puede borrar. */
export function mensajeBorradoCuenta(error: { code?: string; message?: string }): string {
  switch (error.message) {
    case "account_has_history":
      return "Esta cuenta ya cargó datos, como pagos, cuotas o turnos. Queda suspendida para que se sepa quién los cargó.";
    case "account_enabled":
      return "Primero suspendé la cuenta y guardá el cambio. Después podés borrarla.";
    case "cannot_delete_own_account":
      return "No podés borrar la cuenta con la que entraste.";
    case "access_changed":
      return "Esta cuenta cambió. Volvé a cargar la página antes de borrarla.";
    case "account_not_found":
      return "Esta cuenta ya no existe. Volvé a cargar la página.";
    default:
      return "No se pudo borrar la cuenta. Volvé a intentar.";
  }
}

/** Mensaje claro para cada motivo por el que una ficha no se puede borrar. */
export function mensajeBorradoEmpleado(error: {
  code?: string;
  message?: string;
}): string {
  switch (error.message) {
    case "employee_has_history":
      return "Esta persona tiene turnos o entrevistas registrados. La ficha queda dada de baja para conservar ese historial.";
    case "employee_active":
      return "Primero dalo de baja. Después podés borrar la ficha.";
    case "employee_changed":
      return "La ficha cambió. Volvé a cargar la página antes de borrarla.";
    case "employee_not_found":
      return "Esta ficha ya no existe.";
    default:
      return "No se pudo borrar la ficha. Volvé a intentar.";
  }
}
