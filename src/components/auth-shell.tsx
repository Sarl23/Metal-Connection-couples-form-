import { Logo } from "@/components/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid flex-1 md:grid-cols-2">
      <section className="flex flex-col px-6 py-8 md:px-14">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-12">{children}</div>
      </section>
      <aside className="hidden flex-col justify-end bg-brand p-14 text-white md:flex">
        <p className="font-display text-4xl leading-tight">
          Dos miradas sobre la misma relación, puestas una al lado de la otra.
        </p>
        <p className="mt-6 max-w-md text-sm text-white/80">
          Cada integrante responde por separado. Sus respuestas son privadas hasta que la
          profesional las compara.
        </p>
      </aside>
    </main>
  );
}
