/**
 * Esqueleto mientras carga cualquier pantalla de la app. Para los lectores de
 * pantalla se anuncia con texto; lo visual queda oculto para no leer cajas vacías.
 */
export default function CargandoSeccion() {
  return (
    <div aria-busy="true" className="space-y-6">
      <p role="status" className="sr-only">
        Cargando la pantalla, esperá un momento…
      </p>
      <div
        aria-hidden="true"
        className="animate-pulse space-y-6 motion-reduce:animate-none"
      >
        {/* Título */}
        <div className="h-10 w-3/4 max-w-md rounded-md bg-piedra-200 sm:h-12" />

        {/* Banda de la próxima acción */}
        <div className="grid gap-4 rounded-md bg-piedra-200 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 shrink-0 rounded-md bg-piedra-300 sm:h-14 sm:w-14" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-7 w-4/5 max-w-sm rounded-md bg-piedra-300" />
              <div className="h-5 w-3/5 max-w-xs rounded-md bg-piedra-300" />
            </div>
          </div>
          <div className="h-12 w-full rounded-md bg-piedra-300 sm:w-40" />
        </div>

        {/* Piso de baldosas */}
        <div className="grid gap-px overflow-hidden rounded-md border border-piedra-200 bg-piedra-200 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-6 w-2/3 rounded-md bg-piedra-200" />
                  <div className="h-5 w-1/2 rounded-md bg-piedra-100" />
                </div>
                <div className="h-9 w-10 rounded-md bg-piedra-200" />
              </div>
              <div className="mt-5 space-y-3">
                <div className="h-5 w-full rounded-md bg-piedra-100" />
                <div className="h-5 w-4/5 rounded-md bg-piedra-100" />
                <div className="h-5 w-5/6 rounded-md bg-piedra-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
