import { faTimeline } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "My timeline · Crystal People" };

export default function Page() {
  return (
    <>
      <PageHeader title="Timeline" />
      <EmptyState icon={faTimeline} title="Your review timeline">
        Each month&apos;s scores and your manager&apos;s feedback, newest first.
      </EmptyState>
    </>
  );
}
