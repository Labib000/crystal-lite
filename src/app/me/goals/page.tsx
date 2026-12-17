import { faBullseye } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "My goals · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Goals" />
      <EmptyState icon={faBullseye} title="Your goals">
        Goals agreed with your manager and how each one went.
      </EmptyState>
    </>
  );
}
