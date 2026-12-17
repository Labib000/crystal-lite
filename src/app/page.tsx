import { faArrowDown, faBullseye, faClipboardCheck, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { HomeLink } from "@/components/HomeLink";
import { Preview } from "@/components/landing/Preview";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/ui/Icon";

const features = [
  {
    icon: faClipboardCheck,
    title: "Monthly check-ins",
    text: "Score output quality, attendance and teamwork from 1 to 5 and add a comment. About a minute per person, and everyone sees their own history.",
  },
  {
    icon: faBullseye,
    title: "Goals that carry over",
    text: "Agree a goal in one review and check it in the next. Met, partly or missed - it all shows up on the timeline.",
  },
  {
    icon: faWandMagicSparkles,
    title: "AI that helps, not decides",
    text: "Gemini drafts comments, spots who's slipping or rising, and suggests goals. Nothing is saved until the manager clicks.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-gray-50">
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-40 h-[28rem] w-[28rem] rounded-full bg-navy-light/50 blur-3xl" />

        <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo variant="light" className="h-8 w-auto sm:h-9" priority />
            <span className="mb-2.5 hidden border-l border-white/25 pl-3 text-[11px] leading-5 font-semibold tracking-[0.2em] text-white/75 uppercase sm:inline">People</span>
          </div>
          <HomeLink look="bar" />
        </header>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-8 pb-16 sm:px-6 sm:pt-12 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:pt-16 lg:pb-24">
          <div className="animate-fade-up motion-reduce:animate-none">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-sky-100 ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
              For the Crystal Cold Chain team
            </p>
            <h1 className="mt-5 text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Monthly check-ins that actually help people grow.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              Score output quality, attendance and teamwork, agree a goal for next month, and see progress over time, with Gemini helping you write
              it up.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <HomeLink />
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                How it works
                <Icon icon={faArrowDown} className="text-xs" />
              </a>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms] motion-reduce:animate-none">
            <Preview />
          </div>
        </div>
      </section>

      <main id="how-it-works" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">How it works</h2>
        <p className="mt-2 max-w-2xl text-gray-600">One short review a month, a goal to work on, and a clear picture of how things are going.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {features.map((f) => (
            <section key={f.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-navy/5 text-navy-light">
                <Icon icon={f.icon} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.text}</p>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Crystal People</span>
          <span>Crystal Cold Chain</span>
        </div>
      </footer>
    </div>
  );
}
