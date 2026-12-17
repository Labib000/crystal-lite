import { TeamList } from "@/components/team/TeamList";

export const metadata = { title: "Archived employees · Crystal People" };

export default function Page() {
  return <TeamList view="archived" />;
}
