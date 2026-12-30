import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Mis formularios" };

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const profile = await requireRole("customer");

  return (
    <>
      <header className="border-b border-rule bg-white">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-5">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-4">
            <span className="hidden text-sm sm:inline">{profile.full_name || profile.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">{children}</main>
    </>
  );
}
