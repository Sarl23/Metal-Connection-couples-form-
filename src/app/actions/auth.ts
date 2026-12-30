"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPostAuthPath, getSafeNextPath } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types";

export type AuthFormState = { error?: string; message?: string };

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Confirma tu correo antes de iniciar sesión.",
  user_already_exists: "Ya existe una cuenta con ese correo.",
  weak_password: "La contraseña es demasiado débil.",
  over_email_send_rate_limit: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
};

function describeError(error: { code?: string }): string {
  return (
    (error.code && ERROR_MESSAGES[error.code]) ||
    "No pudimos completar la solicitud. Inténtalo de nuevo."
  );
}

async function getRole(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<UserRole> {
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single<{ role: UserRole }>();
  return data?.role ?? "customer";
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Escribe tu correo y tu contraseña." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: describeError(error) };

  const role = await getRole(supabase, data.user.id);
  redirect(getPostAuthPath(role, String(formData.get("next") ?? "")));
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = getSafeNextPath(String(formData.get("next") ?? ""));
  if (!fullName || !email) return { error: "Escribe tu nombre y tu correo." };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };

  const origin = (await headers()).get("origin") ?? "";
  const confirmUrl = next
    ? `${origin}/auth/confirm?next=${encodeURIComponent(next)}`
    : `${origin}/auth/confirm`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: confirmUrl },
  });
  if (error) return { error: describeError(error) };

  // No session means the project requires email confirmation first.
  if (!data.session || !data.user) {
    return { message: "Te enviamos un correo para confirmar tu cuenta. Después inicia sesión." };
  }

  const role = await getRole(supabase, data.user.id);
  redirect(getPostAuthPath(role, next));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
