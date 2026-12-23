// Shared by the auth forms: turn Zod's per-field message arrays into a
// simple field → first-message map for inline display.
export function firstFieldErrors(
  fieldErrors: Record<string, string[] | undefined>,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(fieldErrors)) {
    const first = messages?.[0];
    if (first !== undefined) {
      result[field] = first;
    }
  }
  return result;
}
