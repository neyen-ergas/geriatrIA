import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { ProveedorPermisos } from "@/components/permisos";
import { CierreInactividad } from "@/components/cierre-inactividad";
import { requerirSesion } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const rol = await requerirSesion();

  return (
    <ProveedorPermisos rol={rol}>
      <CierreInactividad />
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-casona-900 focus:inline-flex focus:min-h-11 focus:items-center focus:px-4 focus:text-base focus:font-semibold focus:text-white focus:ring-2 focus:ring-ocre-300 focus:outline-none"
      >
        Saltar al contenido principal
      </a>
      <div className="flex min-h-screen">
        <Sidebar rol={rol} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar rol={rol} />
          <main
            id="contenido-principal"
            tabIndex={-1}
            className="flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 lg:px-8 lg:pt-2 lg:pb-12"
          >
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </ProveedorPermisos>
  );
}
