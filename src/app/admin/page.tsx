import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { SessionStatus } from "@/lib/types";

async function countRows(table: "forms" | "couple_sessions", column?: string, value?: string) {
  const supabase = await createClient();
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (column && value) query = query.eq(column, value);
  const { count } = await query;
  return count ?? 0;
}

const sessionStats: { status: SessionStatus; label: string }[] = [
  { status: "pending", label: "Parejas pendientes" },
  { status: "partial", label: "Respondido por 1 integrante" },
  { status: "completed", label: "Completado por ambos" },
];

export default async function AdminHomePage() {
  const [published, drafts, ...sessions] = await Promise.all([
    countRows("forms", "status", "published"),
    countRows("forms", "status", "draft"),
    ...sessionStats.map(({ status }) => countRows("couple_sessions", "status", status)),
  ]);

  const stats = [
    { label: "Formularios publicados", value: published },
    { label: "Borradores", value: drafts },
    ...sessionStats.map(({ label }, i) => ({ label, value: sessions[i] })),
  ];

  return (
    <>
      <h1 className="text-4xl">Resumen</h1>
      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-rule bg-white p-5">
            <dt className="text-sm text-ink-soft">{stat.label}</dt>
            <dd className="mt-2 font-display text-4xl">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/admin/forms" className="btn btn-solid">
          Ver formularios
        </Link>
        <Link href="/admin/sessions" className="btn btn-ghost">
          Ver parejas
        </Link>
      </div>
    </>
  );
}
