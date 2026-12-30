import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="font-display text-xl tracking-tight">
      Mental <span className="text-brand">Conexión</span>
    </Link>
  );
}
