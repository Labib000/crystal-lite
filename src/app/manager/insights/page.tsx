import { TeamPulse } from "@/components/insights/TeamPulse";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Team pulse · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Team pulse" description="Gemini reads everyone's latest reviews and goals and points out what's worth a look." />
      <TeamPulse />
    </>
  );
}
