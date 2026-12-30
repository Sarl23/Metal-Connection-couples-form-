import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getSafeNextPath } from "@/lib/navigation";

export const metadata = { title: "Crear cuenta" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const safeNext = getSafeNextPath(typeof next === "string" ? next : null);

  return (
    <AuthShell>
      <AuthForm mode="signup" next={safeNext ?? undefined} />
    </AuthShell>
  );
}
