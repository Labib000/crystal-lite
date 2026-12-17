// same rule as hash_password() in the database - keep them in sync
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (new TextEncoder().encode(pw).length > 72) return "That's too long - keep it under 72 characters.";
  if (!/[A-Za-z]/.test(pw)) return "Add at least one letter.";
  if (!/[0-9]/.test(pw)) return "Add at least one number.";
  return null;
}

export const passwordChecks = [
  { label: "At least 8 characters", test: (pw: string) => pw.length >= 8 },
  { label: "A letter", test: (pw: string) => /[A-Za-z]/.test(pw) },
  { label: "A number", test: (pw: string) => /[0-9]/.test(pw) },
];
