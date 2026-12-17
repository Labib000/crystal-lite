import { Logo } from "@/components/Logo";
import { HomeLink } from "@/components/HomeLink";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5">
        <Logo className="mx-auto h-14 w-auto" priority />
        <h1 className="mt-8 text-3xl font-bold text-navy">Crystal People</h1>
        <p className="mt-3 text-gray-600">
          Monthly check-ins, feedback and goals for the team.
        </p>
        <HomeLink />
      </div>
    </main>
  );
}
