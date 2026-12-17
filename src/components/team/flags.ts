import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faHourglassHalf, faSeedling, faStar, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import type { FlagType } from "@/lib/team";
import type { badgeTones } from "@/components/ui/Badge";

export const FLAG_META: Record<FlagType, { label: string; description: string; tone: keyof typeof badgeTones; icon: IconDefinition }> = {
  needs_attention: {
    label: "Needs attention",
    description: "Something's slipping and worth a conversation.",
    tone: "amber",
    icon: faTriangleExclamation,
  },
  top_performer: {
    label: "Top performer",
    description: "Consistently doing great work.",
    tone: "green",
    icon: faStar,
  },
  probation: {
    label: "Probation",
    description: "On a formal improvement period.",
    tone: "red",
    icon: faHourglassHalf,
  },
  new_joiner: {
    label: "New joiner",
    description: "Still settling in - go easy on early scores.",
    tone: "blue",
    icon: faSeedling,
  },
};
