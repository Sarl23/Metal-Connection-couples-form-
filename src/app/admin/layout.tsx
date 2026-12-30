import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Administración" };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profile = await requireRole("admin");

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-rule bg-white px-6 py-5 md:w-60 md:border-r md:border-b-0 md:py-8">
        <Logo href="/admin" />
        <AdminNav />
        <div className="md:mt-auto">
          <p className="truncate text-sm font-medium">{profile.full_name || profile.email}</p>
          <p className="text-xs text-ink-soft">Administradora</p>
          <LogoutButton className="mt-2" />
        </div>
      </aside>
      <main className="flex-1 px-6 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
