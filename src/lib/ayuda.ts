/** Contenido de /ayuda. Vive acá para poder probarlo y reutilizarlo. */

export type Termino = { palabra: string; significado: string };

export const GLOSARIO: readonly Termino[] = [
  {
    palabra: "Consulta",
    significado:
      "Una familia que se comunicó porque le interesa la residencia. Se sigue en Admisión.",
  },
  {
    palabra: "Visita",
    significado:
      "El día y la franja en que la familia viene a conocer la residencia. Se agenda desde la consulta.",
  },
  {
    palabra: "Franja",
    significado: "El momento del día de una visita: mañana o tarde.",
  },
  {
    palabra: "Entrevista",
    significado:
      "La evaluación de la persona antes de entrar: autonomía, salud y necesidades.",
  },
  {
    palabra: "Ingreso",
    significado:
      "Cuando la persona empieza a vivir en la residencia. Se registra en Residentes y abre su cuenta de pagos.",
  },
  {
    palabra: "Estadía",
    significado:
      "El período entre un ingreso y su baja. Una persona puede tener varias estadías.",
  },
  {
    palabra: "Baja",
    significado:
      "Cuando la persona deja la residencia. Su ficha y su historial se conservan.",
  },
  {
    palabra: "Reingreso",
    significado: "Cuando una persona que ya tuvo una baja vuelve a la residencia.",
  },
  {
    palabra: "Cuota",
    significado:
      "Lo que se cobra por un mes de estadía. Se crea sola cada mes con la cuota mensual del residente.",
  },
  {
    palabra: "Vencimiento",
    significado:
      "El día del mes en que se espera el pago. Pasado ese día, la cuota con saldo figura como vencida.",
  },
  {
    palabra: "Titular",
    significado: "La persona del equipo a la que le corresponde un turno.",
  },
  {
    palabra: "Reemplazante",
    significado: "Quien cubre el turno cuando el titular falta.",
  },
  {
    palabra: "Franco",
    significado: "Un día libre del empleado dentro de la grilla de Turnos.",
  },
  {
    palabra: "Perfil",
    significado:
      "Lo que cada cuenta puede ver y hacer: Administrador, Gestión o Solo lectura.",
  },
];

export type Pregunta = { pregunta: string; respuesta: string };

export const PREGUNTAS: readonly Pregunta[] = [
  {
    pregunta: "Me olvidé la contraseña, ¿cómo entro?",
    respuesta:
      "Lo más simple es pedirle a quien administra geriatrIA en la residencia que te mande un enlace por WhatsApp: lo tocás, tocás «Empezar» y elegís una nueva. También podés tocar «Olvidé mi contraseña» en la pantalla de ingreso y escribir tu correo; el enlace llega por correo y hay que abrirlo en el mismo celular o computadora donde lo pediste.",
  },
  {
    pregunta: "¿Cómo cambio mi contraseña?",
    respuesta:
      "Arriba a la derecha tocá «Mi cuenta». Escribí tu contraseña actual y después la nueva dos veces. Si no recordás la actual, salí y usá «Olvidé mi contraseña».",
  },
  {
    pregunta: "Me apareció un aviso de que el dato cambió. ¿Qué hago?",
    respuesta:
      "Otra persona modificó lo mismo mientras vos lo tenías abierto. Volvé a cargar la página, revisá cómo quedó y repetí tu cambio si sigue haciendo falta. Lo que ya estaba guardado no se pierde.",
  },
  {
    pregunta: "¿Cuál es la diferencia entre una consulta y un ingreso?",
    respuesta:
      "La consulta es una familia interesada; todavía no vive acá. El ingreso es cuando la persona empieza a vivir en la residencia. Desde la consulta podés pasar al ingreso cuando se decide.",
  },
  {
    pregunta: "¿Por qué no veo algunas secciones?",
    respuesta:
      "Dependen de tu perfil. Gestión y Solo lectura ven Inicio, Admisión, Residentes y Pagos. Si necesitás otra sección, pedíselo a un Administrador.",
  },
  {
    pregunta: "Una familia debe un mes, pero no aparece en cuotas vencidas.",
    respuesta:
      "Las cuotas se crean solas cada mes con la cuota mensual y el día de vencimiento del residente. Si una cuenta no tiene la del mes, suele ser porque se anuló o porque la cuota mensual está en cero: Inicio avisa cuáles son, y la creás desde la cuenta de esa persona.",
  },
  {
    pregunta: "¿Se puede deshacer una baja o un pago?",
    respuesta:
      "Una baja no se borra: si la persona vuelve, se registra un reingreso. Un pago cargado por error se anula con un motivo, y queda registrado quién lo hizo.",
  },
];
