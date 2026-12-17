import Image from "next/image";

type Props = {
  variant?: "dark" | "light";
  mark?: boolean;
  className?: string;
  priority?: boolean;
};

// "light" is the white version, for navy backgrounds
export function Logo({ variant = "dark", mark = false, className, priority }: Props) {
  const name = mark ? "crystal-mark" : "crystal-logo";
  const suffix = variant === "light" ? "-white" : "";

  return (
    <Image
      src={`/brand/${name}${suffix}.png`}
      alt="Crystal"
      width={mark ? 878 : 1747}
      height={mark ? 878 : 484}
      className={className}
      priority={priority}
    />
  );
}
