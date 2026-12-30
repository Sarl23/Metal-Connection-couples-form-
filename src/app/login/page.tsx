import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getSafeNextPath } from "@/lib/navigation";

export const metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const safeNext = getSafeNextPath(typeof next === "string" ? next : null);

  return (
    <AuthShell>
      <AuthForm mode="login" next={safeNext ?? undefined} />
    </AuthShell>
  );
}
