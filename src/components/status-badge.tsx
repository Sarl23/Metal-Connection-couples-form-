import type { FormStatus, SessionStatus } from "@/lib/types";

const LABELS: Record<FormStatus | SessionStatus, { text: string; className: string }> = {
  draft: { text: "Borrador", className: "bg-stone-100 text-stone-700" },
  published: { text: "Publicado", className: "bg-emerald-50 text-emerald-800" },
  pending: { text: "Pendiente", className: "bg-stone-100 text-stone-700" },
  partial: { text: "Respondido por 1", className: "bg-amber-50 text-amber-800" },
  completed: { text: "Completado por ambos", className: "bg-emerald-50 text-emerald-800" },
};

export function StatusBadge({ status }: { status: FormStatus | SessionStatus }) {
  const { text, className } = LABELS[status];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>
      {text}
    </span>
  );
}
