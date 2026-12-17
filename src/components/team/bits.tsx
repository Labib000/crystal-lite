import { faArrowRight, faArrowTrendDown, faArrowTrendUp, faLock } from "@fortawesome/free-solid-svg-icons";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/components/shell/initials";
import { trend, type Employee, type FlagType } from "@/lib/team";
import { FLAG_META } from "./flags";

const avatarColours = [
  "from-sky-500 to-navy-light",
  "from-emerald-500 to-teal-700",
  "from-violet-500 to-indigo-700",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-700",
  "from-cyan-500 to-blue-700",
];

// same person, same colour, every time
function colourFor(id: string) {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return avatarColours[n % avatarColours.length];
}

export function Avatar({ id, name, size = "md" }: { id: string; name: string; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "h-16 w-16 text-xl" : "h-10 w-10 text-sm";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ${dims} ${colourFor(id)}`}>
      {initials(name)}
    </span>
  );
}

export function FlagBadge({ type }: { type: FlagType | null }) {
  if (!type) return null;
  const meta = FLAG_META[type];
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: Employee["role"] }) {
  return role === "manager" ? <Badge tone="navy">Manager</Badge> : null;
}

export function LockedBadge({ locked }: { locked: boolean }) {
  return locked ? (
    <Badge tone="red" icon={faLock}>
      Locked
    </Badge>
  ) : null;
}

export function Score({ employee }: { employee: Employee }) {
  if (employee.latest_avg == null) return <span className="text-sm text-gray-400">No reviews yet</span>;
  const direction = trend(employee);
  const look = {
    up: { icon: faArrowTrendUp, cls: "text-green-600", label: "Improving" },
    down: { icon: faArrowTrendDown, cls: "text-red-600", label: "Dropping" },
    flat: { icon: faArrowRight, cls: "text-gray-400", label: "Steady" },
  };
  const t = direction ? look[direction] : null;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-sm font-semibold text-gray-900 tabular-nums">{employee.latest_avg.toFixed(1)}</span>
      <span className="text-xs text-gray-400">/ 5</span>
      {t && (
        <span title={`${t.label} (was ${employee.previous_avg?.toFixed(1)})`} className={`text-xs ${t.cls}`}>
          <Icon icon={t.icon} />
          <span className="sr-only">{t.label}</span>
        </span>
      )}
    </span>
  );
}

export function MonthStatus({ done }: { done: boolean }) {
  return done ? <Badge tone="green">Reviewed</Badge> : <Badge tone="gray">Pending</Badge>;
}

export function formatDate(value: string | null, withYear = true) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
}
