export const MY_REPORTS_KEY = "wassalni:myReports";

/** Printed reference for a report, e.g. WSL-2026-3F9A2. */
export function refFor(id: string, createdAt?: string) {
  const year = createdAt ? new Date(createdAt).getFullYear() : new Date().getFullYear();
  return `WSL-${year}-${String(id).slice(-5).toUpperCase()}`;
}
