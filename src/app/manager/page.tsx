import { faGauge } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "Overview · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Overview" />
      <EmptyState icon={faGauge} title="Your team at a glance">
        Review progress for the month, team averages and anyone who needs attention will show up here.
      </EmptyState>
    </>
  );
}
