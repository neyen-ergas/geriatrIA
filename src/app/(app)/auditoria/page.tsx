import Link from "next/link";
import {
  Aviso,
  BotonEnlace,
  Button,
  CLASES_ENLACE,
  Card,
  EncabezadoPagina,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { PaginacionListado } from "@/components/paginacion-listado";
import { requerirSesion } from "@/lib/auth";
import { listarAccesos } from "@/lib/accesos-datos";
import { listarAuditoria } from "@/lib/auditoria-datos";
import {
  ACCIONES_AUDITORIA,
  ETIQUETAS_ACCION,
  ETIQUETAS_TABLA,
  TABLAS_AUDITORIA,
  enlaceAuditoria,
  leerFiltrosAuditoria,
} from "@/lib/auditoria";
import { ListaAuditoria } from "./lista-auditoria";

export const metadata = { title: "Auditoría · geriatrIA" };

export default async function AuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.ReactElement> {
  await requerirSesion("administration");
  const parametros = await searchParams;
  const { filtros, error } = leerFiltrosAuditoria(parametros);
  const [cuentas, listado] = await Promise.all([
    listarAccesos(),
    error ? Promise.resolve(null) : listarAuditoria(filtros, parametros.pagina),
  ]);
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Auditoría"
        bajada={
          <>
            Quién cambió cada registro, cuándo y qué valores quedaron guardados. Fechas y
            horarios de Argentina.
            <span className="mt-1 block text-piedra-600">
              El historial previo incluye únicamente la información que ya se conservaba.
              Los cambios completos se registran desde la activación de Auditoría.
            </span>
          </>
        }
      />

      <Card className="p-5 sm:p-6">
        <form
          action="/auditoria"
          method="get"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <Label htmlFor="tabla">Sección</Label>
            <Select id="tabla" name="tabla" defaultValue={filtros.tabla || ""}>
              <option value="">Todas</option>
              {TABLAS_AUDITORIA.map(tabla => (
                <option key={tabla} value={tabla}>
                  {ETIQUETAS_TABLA[tabla]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="accion">Tipo de cambio</Label>
            <Select id="accion" name="accion" defaultValue={filtros.accion || ""}>
              <option value="">Todos</option>
              {ACCIONES_AUDITORIA.map(accion => (
                <option key={accion} value={accion}>
                  {ETIQUETAS_ACCION[accion]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="autor">Autor</Label>
            <Select id="autor" name="autor" defaultValue={filtros.autor || ""}>
              <option value="">Todos</option>
              <option value="sin-usuario">Sin usuario identificado</option>
              {cuentas.map(cuenta => (
                <option key={cuenta.user_id} value={cuenta.user_id}>
                  {cuenta.email || cuenta.employee_name || "Cuenta sin correo"}
                </option>
              ))}
              {filtros.autor &&
                filtros.autor !== "sin-usuario" &&
                !cuentas.some(cuenta => cuenta.user_id === filtros.autor) && (
                  <option value={filtros.autor}>Cuenta histórica seleccionada</option>
                )}
            </Select>
          </div>
          <div>
            <Label htmlFor="desde">Desde</Label>
            <Input id="desde" name="desde" type="date" defaultValue={filtros.desde} />
          </div>
          <div>
            <Label htmlFor="hasta">Hasta (inclusive)</Label>
            <Input id="hasta" name="hasta" type="date" defaultValue={filtros.hasta} />
          </div>
          {filtros.registro && (
            <input type="hidden" name="registro" value={filtros.registro} />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
            <Button type="submit" className="w-full sm:w-auto">
              Filtrar
            </Button>
            <BotonEnlace href="/auditoria" variant="outline" className="w-full sm:w-auto">
              Limpiar filtros
            </BotonEnlace>
          </div>
        </form>
      </Card>
      {filtros.registro && (
        <Aviso
          tono="info"
          titulo="Mostrando el historial de un registro."
          accion={
            <Link
              href={enlaceAuditoria({ ...filtros, registro: undefined })}
              className={`${CLASES_ENLACE} inline-flex min-h-11 items-center text-base`}
            >
              Ver todos los registros de esta selección
            </Link>
          }
        />
      )}
      {error ? (
        <Aviso tono="error" titulo="Revisá los filtros">
          {error}
        </Aviso>
      ) : (
        listado && (
          <>
            <ListaAuditoria
              eventos={listado.eventos}
              volver={enlaceAuditoria(filtros, listado.pagina)}
            />
            <PaginacionListado
              pagina={listado.pagina}
              total={listado.total}
              etiqueta="eventos"
              anterior={enlaceAuditoria(filtros, listado.pagina - 1)}
              siguiente={enlaceAuditoria(filtros, listado.pagina + 1)}
            />
          </>
        )
      )}
    </div>
  );
}
