import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faBoxArchive,
  faBullseye,
  faCalendarCheck,
  faChartLine,
  faClipboardCheck,
  faClockRotateLeft,
  faFlag,
  faGauge,
  faHeartPulse,
  faHouse,
  faIdBadge,
  faKey,
  faTimeline,
  faUserGear,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import type { Role } from "@/lib/types";

export type NavLink = { label: string; href: string; icon: IconDefinition };
export type NavGroup = { id: string; label: string; icon: IconDefinition; items: NavLink[] };
export type NavEntry = ({ kind: "link" } & NavLink) | ({ kind: "group" } & NavGroup);

const account: NavEntry = {
  kind: "group",
  id: "account",
  label: "Account",
  icon: faUserGear,
  items: [{ label: "Change password", href: "/account/password", icon: faKey }],
};

const managerNav: NavEntry[] = [
  { kind: "link", label: "Overview", href: "/manager", icon: faGauge },
  {
    kind: "group",
    id: "team",
    label: "Team",
    icon: faUsers,
    items: [
      { label: "Employees", href: "/manager/team", icon: faIdBadge },
      { label: "Flagged", href: "/manager/team/flagged", icon: faFlag },
      { label: "Archived", href: "/manager/team/archived", icon: faBoxArchive },
    ],
  },
  {
    kind: "group",
    id: "reviews",
    label: "Reviews",
    icon: faClipboardCheck,
    items: [
      { label: "This month", href: "/manager/reviews", icon: faCalendarCheck },
      { label: "History", href: "/manager/reviews/history", icon: faClockRotateLeft },
    ],
  },
  {
    kind: "group",
    id: "growth",
    label: "Growth",
    icon: faChartLine,
    items: [
      { label: "Team pulse", href: "/manager/insights", icon: faHeartPulse },
      { label: "Goals", href: "/manager/goals", icon: faBullseye },
    ],
  },
  account,
];

const employeeNav: NavEntry[] = [
  { kind: "link", label: "My overview", href: "/me", icon: faHouse },
  {
    kind: "group",
    id: "progress",
    label: "My progress",
    icon: faChartLine,
    items: [
      { label: "Timeline", href: "/me/timeline", icon: faTimeline },
      { label: "Goals", href: "/me/goals", icon: faBullseye },
    ],
  },
  account,
];

export function navFor(role: Role) {
  return role === "manager" ? managerNav : employeeNav;
}

// Longest matching href wins, so /manager/team/abc still lights up "Employees"
// and /manager/team/flagged doesn't also light up "Employees".
export function findActive(nav: NavEntry[], pathname: string) {
  let best: { link: NavLink; group: NavGroup | null } | null = null;

  const consider = (link: NavLink, group: NavGroup | null) => {
    const matches = pathname === link.href || pathname.startsWith(link.href + "/");
    if (matches && (!best || link.href.length > best.link.href.length)) best = { link, group };
  };

  for (const entry of nav) {
    if (entry.kind === "link") consider(entry, null);
    else entry.items.forEach((item) => consider(item, entry));
  }
  return best as { link: NavLink; group: NavGroup | null } | null;
}
