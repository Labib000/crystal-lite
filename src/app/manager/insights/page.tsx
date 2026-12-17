import { faHeartPulse } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "Team pulse · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Team pulse" />
      <EmptyState icon={faHeartPulse} title="Team pulse">
        Trends across the team - who is improving, who might be struggling, and patterns by department.
      </EmptyState>
    </>
  );
}
