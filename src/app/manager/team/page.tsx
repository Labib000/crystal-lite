import { TeamList } from "@/components/team/TeamList";

export const metadata = { title: "Employees · Crystal People" };

export default function Page() {
  return <TeamList view="active" />;
}
