"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Aviso, Button, Input, Label } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { errorRecuperacion } from "@/lib/recuperacion-contrasena";

export function FormularioRecuperacion(): React.ReactElement {
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (espera === 0) return;
    const temporizador = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(temporizador);
  }, [espera]);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando || espera > 0) return;
    const correo = new FormData(event.currentTarget).get("email");
    if (typeof correo !== "string" || !correo.trim()) return;
    setEnviando(true);
    setError("");
    setMensaje("");
    try {
      const supabase = createClient();
      // Si había una sesión vieja que ya no se puede renovar, el SDK la borra al
      // cargarla y borra también los verificadores pendientes. Hay que esperar
      // eso antes de crear el del pedido nuevo.
      await supabase.auth.getSession();
      const { error } = await supabase.auth.resetPasswordForEmail(correo.trim(), {
        redirectTo: `${window.location.origin}/auth/recuperar`,
      });
      if (error) {
        setError(errorRecuperacion(error));
      } else {
        setMensaje(
          "Si el correo tiene una cuenta, recibirás un enlace. Revisá también la carpeta de spam. Usá el último correo recibido.",
        );
      }
    } catch {
      setError("No se pudo conectar. Intentá nuevamente más tarde.");
    } finally {
      setEnviando(false);
      setEspera(60);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-5 space-y-5">
      <div>
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={254}
          disabled={enviando || espera > 0}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "recuperar-error" : undefined}
          className="min-h-12 text-lg"
        />
      </div>
      {error && (
        <div id="recuperar-error">
          <Aviso tono="error" titulo={error} />
        </div>
      )}
      {mensaje && (
        <Aviso tono="exito" titulo="Pedido enviado">
          {mensaje}
        </Aviso>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={enviando || espera > 0}
        className="w-full text-lg tabular-nums"
      >
        {enviando
          ? "Enviando…"
          : espera > 0
            ? `Esperá ${espera} segundos`
            : "Enviar enlace"}
      </Button>
    </form>
  );
}
