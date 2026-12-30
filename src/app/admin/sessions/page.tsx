import { StatusBadge } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import type { CoupleSession } from "@/lib/types";

export const metadata = { title: "Parejas" };

type SessionRow = CoupleSession & { forms: { title: string } | null };

export default async function AdminSessionsPage() {
  const supabase = await createClient();
  const { data: sessions } = await supabase
    .from("couple_sessions")
    .select("*, forms(title)")
    .order("created_at", { ascending: false })
    .returns<SessionRow[]>();

  return (
    <>
      <h1 className="text-4xl">Parejas</h1>
      {sessions?.length ? (
        <div className="mt-8 overflow-x-auto rounded-xl border border-rule bg-white">
          <table className="w-full text-left text-sm">
            <thead className="text-ink-soft">
              <tr className="border-b border-rule">
                <th className="px-5 py-3 font-medium">Pareja</th>
                <th className="px-5 py-3 font-medium">Formulario</th>
                <th className="px-5 py-3 font-medium">Código</th>
                <th className="px-5 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td className="px-5 py-3">{session.label || "Sin nombre"}</td>
                  <td className="px-5 py-3">{session.forms?.title}</td>
                  <td className="px-5 py-3 font-mono">{session.share_code}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={session.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-8 rounded-xl border border-dashed border-rule p-8 text-ink-soft">
          Aún no hay formularios compartidos con parejas.
        </p>
      )}
    </>
  );
}
