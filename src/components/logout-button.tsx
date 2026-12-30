import { logout } from "@/app/actions/auth";

export function LogoutButton({ className = "" }: { className?: string }) {
  return (
    <form action={logout}>
      <button
        className={`text-sm text-ink-soft underline-offset-4 hover:text-brand hover:underline ${className}`}
      >
        Cerrar sesión
      </button>
    </form>
  );
}
