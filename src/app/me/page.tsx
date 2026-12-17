import { faHouse } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "My overview · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="My overview" />
      <EmptyState icon={faHouse} title="Your check-ins">
        Your latest scores, this month&apos;s goals and a short summary of how you&apos;re growing.
      </EmptyState>
    </>
  );
}
