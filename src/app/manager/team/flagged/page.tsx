import { TeamList } from "@/components/team/TeamList";

export const metadata = { title: "Flagged employees · Crystal People" };

export default function Page() {
  return <TeamList view="flagged" />;
}
