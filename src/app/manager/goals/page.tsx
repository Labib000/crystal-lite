import { faBullseye } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "Team goals · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Goals" />
      <EmptyState icon={faBullseye} title="Team goals">
        Goals agreed in each review and whether they were met the following month.
      </EmptyState>
    </>
  );
}
