"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthFormState } from "@/app/actions/auth";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const isSignup = mode === "signup";
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    isSignup ? signup : login,
    {},
  );
  const switchBase = isSignup ? "/login" : "/signup";
  const switchHref = next ? `${switchBase}?next=${encodeURIComponent(next)}` : switchBase;

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl">{isSignup ? "Crea tu cuenta" : "Inicia sesión"}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        {isSignup
          ? "Regístrate para responder el formulario que te compartieron."
          : "Entra para ver tus formularios y resultados."}
      </p>
      <form action={formAction} className="mt-8 flex flex-col gap-4">
        {next && <input type="hidden" name="next" value={next} />}
        {isSignup && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Nombre completo
            <input name="full_name" required autoComplete="name" className="field" />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Correo electrónico
          <input name="email" type="email" required autoComplete="email" className="field" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Contraseña
          <input
            name="password"
            type="password"
            required
            minLength={isSignup ? 8 : undefined}
            autoComplete={isSignup ? "new-password" : "current-password"}
            className="field"
          />
          {isSignup && <span className="font-normal text-ink-soft">Mínimo 8 caracteres.</span>}
        </label>
        {state.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state.message && (
          <p role="status" className="text-sm text-emerald-700">
            {state.message}
          </p>
        )}
        <button disabled={pending} className="btn btn-solid mt-2">
          {pending ? "Un momento…" : isSignup ? "Crear cuenta" : "Entrar"}
        </button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        {isSignup ? "¿Ya tienes cuenta? " : "¿Aún no tienes cuenta? "}
        <Link href={switchHref} className="font-medium text-brand underline underline-offset-4">
          {isSignup ? "Inicia sesión" : "Regístrate"}
        </Link>
      </p>
    </div>
  );
}
