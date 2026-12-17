import { passwordChecks } from "@/lib/password-rules";

export function PasswordChecklist({ value }: { value: string }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {passwordChecks.map((check) => {
        const ok = check.test(value);
        return (
          <li key={check.label} className={ok ? "text-green-700" : "text-gray-500"}>
            {ok ? "✓" : "○"} {check.label}
          </li>
        );
      })}
    </ul>
  );
}
