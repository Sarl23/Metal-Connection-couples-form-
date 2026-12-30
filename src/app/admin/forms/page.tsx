import { StatusBadge } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import type { Form } from "@/lib/types";

export const metadata = { title: "Formularios" };

export default async function AdminFormsPage() {
  const supabase = await createClient();
  const { data: forms } = await supabase
    .from("forms")
    .select("id, title, description, status, created_at, updated_at, published_at")
    .order("updated_at", { ascending: false })
    .returns<Form[]>();

  return (
    <>
      <h1 className="text-4xl">Formularios</h1>
      {forms?.length ? (
        <ul className="mt-8 divide-y divide-rule rounded-xl border border-rule bg-white">
          {forms.map((form) => (
            <li key={form.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{form.title}</p>
                {form.description && (
                  <p className="truncate text-sm text-ink-soft">{form.description}</p>
                )}
              </div>
              <StatusBadge status={form.status} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-xl border border-dashed border-rule p-8 text-ink-soft">
          Aún no hay formularios.
        </p>
      )}
    </>
  );
}
