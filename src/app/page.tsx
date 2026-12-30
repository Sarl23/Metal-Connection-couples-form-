import Link from "next/link";
import { Logo } from "@/components/logo";

const steps = [
  {
    title: "Reciben un enlace",
    text: "La profesional crea una sesión para la pareja y comparte un enlace o un código. Ese código une las respuestas de los dos.",
  },
  {
    title: "Cada uno responde por separado",
    text: "Con su propia cuenta, sin ver lo que contestó la otra persona. Al terminar, cada quien ve su resultado individual.",
  },
  {
    title: "Se comparan los resultados",
    text: "Cuando ambos terminan, la profesional genera un reporte en PDF con el puntaje de compatibilidad y las diferencias entre los dos.",
  },
];

const questionTypes = [
  {
    title: "Escala",
    text: "Qué tan de acuerdo estás con una afirmación, de 1 a 5 o de 1 a 10.",
  },
  {
    title: "Selección única",
    text: "Eliges la opción que mejor te describe.",
  },
  {
    title: "Orden de prioridad",
    text: "Eliges varias opciones y las ordenas de la más a la menos importante.",
  },
];

export default function LandingPage() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/login" className="hover:text-brand">
            Iniciar sesión
          </Link>
          <Link href="/signup" className="btn btn-ghost !py-2">
            Registrarse
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 pt-14 pb-20 md:grid-cols-12 md:pt-24">
          <div className="md:col-span-8">
            <p className="text-sm tracking-[0.2em] text-brand uppercase">
              Formularios de compatibilidad para parejas
            </p>
            <h1 className="mt-6 text-5xl leading-[1.05] md:text-7xl">
              Lo que cada uno piensa, <em className="text-brand">antes</em> de hablarlo juntos.
            </h1>
            <p className="mt-8 max-w-xl text-lg text-ink-soft">
              Los dos responden el mismo formulario por separado. Después, una profesional compara
              las respuestas y les muestra en qué coinciden y en qué no.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/signup" className="btn btn-solid">
                Crear mi cuenta
              </Link>
              <Link href="/login" className="btn btn-ghost">
                Ya tengo cuenta
              </Link>
            </div>
          </div>
          <aside className="self-end border-l border-brand pl-6 text-sm text-ink-soft md:col-span-4">
            <p className="font-display text-2xl text-ink">Tus respuestas son privadas.</p>
            <p className="mt-3">
              Tu pareja no puede ver lo que contestaste. Solo la profesional que les compartió el
              formulario ve las respuestas de ambos.
            </p>
          </aside>
        </section>

        <section className="border-y border-rule bg-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-20">
            <h2 className="text-3xl md:text-4xl">Cómo funciona</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title} className="border-t border-ink pt-6">
                  <span className="font-display text-xl text-brand">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-2xl">{step.title}</h3>
                  <p className="mt-3 text-ink-soft">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-20 md:grid-cols-12">
          <div className="md:col-span-4">
            <h2 className="text-3xl md:text-4xl">Qué te vamos a preguntar</h2>
            <p className="mt-4 text-ink-soft">
              No hay respuestas correctas. Contesta pensando en ti, no en lo que crees que diría tu
              pareja.
            </p>
          </div>
          <ul className="md:col-span-8">
            {questionTypes.map((type) => (
              <li
                key={type.title}
                className="grid gap-2 border-b border-rule py-6 md:grid-cols-3 md:gap-6"
              >
                <h3 className="text-xl">{type.title}</h3>
                <p className="text-ink-soft md:col-span-2">{type.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-brand text-white">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between">
            <h2 className="max-w-xl text-3xl md:text-4xl">
              ¿Te compartieron un formulario? Entra con tu cuenta para responderlo.
            </h2>
            <Link href="/login" className="btn bg-white text-brand hover:bg-brand-wash">
              Iniciar sesión o registrarme
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-2 px-6 py-8 text-sm text-ink-soft">
        <span>Mental Conexión · Ariadna Castaño Lamprea</span>
        <a href="https://www.instagram.com/mentalconexion" className="hover:text-brand">
          @mentalconexion
        </a>
      </footer>
    </>
  );
}
