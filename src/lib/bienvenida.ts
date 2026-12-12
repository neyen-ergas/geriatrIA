/**
 * Textos y reglas del alta guiada: lo que recibe por WhatsApp la persona
 * invitada, los pasos de la bienvenida y el recorrido de Inicio. Viven acá para
 * probarlos sin navegador y para que la pantalla de Accesos y la bienvenida
 * digan lo mismo.
 */

/**
 * Lo que dura el enlace. Supabase lo controla con Authentication → Email OTP
 * Expiration (una hora por defecto): si se cambia ahí, hay que cambiarlo acá para
 * que el mensaje no prometa una hora que no es.
 */
export const VIGENCIA_INVITACION_MINUTOS = 60;

export const LARGO_MINIMO_CONTRASENA = 12;

export const TOTAL_PASOS_BIENVENIDA = 3;

/** Hora en que vence un enlace creado en `desde`, como la lee alguien en Argentina. */
export function horaVencimiento(desde: Date): string {
  const vence = new Date(desde.getTime() + VIGENCIA_INVITACION_MINUTOS * 60_000);
  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(vence);
}

/**
 * Mensaje que manda el Administrador. Está escrito para alguien que nunca usó
 * un sistema: dice qué tocar, cuál es su usuario y qué hacer si no anda.
 */
export function mensajeWhatsApp({
  enlace,
  correo,
  vence,
}: {
  enlace: string;
  correo: string;
  vence: string;
}): string {
  return [
    "¡Hola! Te invitamos a usar geriatrIA, el sistema de la residencia.",
    "",
    "1. Tocá este enlace:",
    enlace,
    "2. Tocá el botón «Empezar».",
    "3. Elegí tu contraseña.",
    "",
    `Tu usuario es: ${correo}`,
    "",
    `El enlace sirve una sola vez y vence hoy a las ${vence}. Si no te funciona, avisame y te mando otro.`,
  ].join("\n");
}

/**
 * Mensaje para quien ya tiene cuenta y se olvidó la contraseña. La contraseña
 * anterior sigue sirviendo hasta que use el enlace.
 */
export function mensajeWhatsAppNuevaContrasena({
  enlace,
  correo,
  vence,
}: {
  enlace: string;
  correo: string;
  vence: string;
}): string {
  return [
    "¡Hola! Te mando un enlace para que elijas una contraseña nueva de geriatrIA.",
    "",
    "1. Tocá este enlace:",
    enlace,
    "2. Tocá el botón «Empezar».",
    "3. Elegí tu contraseña nueva.",
    "",
    `Tu usuario sigue siendo: ${correo}`,
    "",
    `El enlace sirve una sola vez y vence hoy a las ${vence}. Si no te funciona, avisame y te mando otro.`,
  ].join("\n");
}

/** Cuántas letras o números le faltan a la contraseña para llegar al mínimo. */
export function caracteresFaltantes(contrasena: string): number {
  return Math.max(0, LARGO_MINIMO_CONTRASENA - [...contrasena].length);
}

export function avisoLargoContrasena(contrasena: string): string {
  const faltan = caracteresFaltantes(contrasena);
  if (contrasena.length === 0) {
    return `Tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} letras, números o espacios.`;
  }
  if (faltan === 0) return "Largo correcto.";
  return faltan === 1 ? "Falta 1 más." : `Faltan ${faltan} más.`;
}

export type PasoRecorrido = { titulo: string; texto: string };

/** Lo que muestra Inicio la primera vez que entra alguien recién invitado. */
export const PASOS_RECORRIDO: readonly PasoRecorrido[] = [
  {
    titulo: "Esto es Inicio",
    texto:
      "Cada vez que entres vas a ver primero esta pantalla. Muestra lo que hay para hoy en la residencia.",
  },
  {
    titulo: "El menú",
    texto:
      "En la computadora el menú está a la izquierda. En el celular está abajo: tocá «Más» para ver el resto de las secciones.",
  },
  {
    titulo: "Si tenés dudas",
    texto:
      "Entrá a «Ayuda». Explica qué significa cada palabra y responde las preguntas más comunes.",
  },
  {
    titulo: "Para salir",
    texto:
      "Tocá «Cerrar sesión», arriba a la derecha. Si dejás geriatrIA sin usar 30 minutos, se cierra sola para cuidar los datos.",
  },
];
