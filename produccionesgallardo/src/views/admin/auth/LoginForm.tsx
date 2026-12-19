"use client";

import { useActionState } from "react";
import { CircleAlert, Loader2, Lock, Mail } from "lucide-react";
import { login } from "@/actions/auth.actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-5">
      <label className="block">
        <span className="label">Correo</span>
        <span className="relative block">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input name="email" type="email" required autoComplete="username" className="input pl-10" placeholder="nombre@empresa.com" />
        </span>
      </label>
      <label className="block">
        <span className="label">Contraseña</span>
        <span className="relative block">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input name="password" type="password" required autoComplete="current-password" className="input pl-10" />
        </span>
      </label>
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
          <CircleAlert className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <button disabled={pending} className="btn-gold w-full py-3">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Ingresando…
          </>
        ) : (
          "Ingresar"
        )}
      </button>
    </form>
  );
}
