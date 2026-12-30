import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Submission } from "@/lib/types";

type SubmissionRow = Submission & {
  couple_sessions: { forms: { title: string } | null } | null;
};

export default async function DashboardPage() {
  const profile = await requireRole("customer");
  const supabase = await createClient();
  const { data: submissions } = await supabase
    .from("submissions")
    .select("*, couple_sessions(forms(title))")
    .eq("respondent_id", profile.id)
    .order("created_at", { ascending: false })
    .returns<SubmissionRow[]>();

  return (
    <>
      <h1 className="text-4xl">Mis formularios</h1>
      {submissions?.length ? (
        <ul className="mt-8 divide-y divide-rule rounded-xl border border-rule bg-white">
          {submissions.map((submission) => (
            <li key={submission.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <p className="font-medium">
                {submission.couple_sessions?.forms?.title ?? "Formulario"}
              </p>
              <p className="text-sm text-ink-soft">
                {submission.status === "submitted"
                  ? `Resultado: ${submission.total_score} de ${submission.max_score}`
                  : "Sin terminar"}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-xl border border-dashed border-rule p-8 text-ink-soft">
          Todavía no tienes formularios. Cuando la profesional te comparta un enlace o un código,
          aparecerá aquí.
        </p>
      )}
    </>
  );
}
