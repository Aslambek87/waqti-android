/** Keep each package in exactly one group, including after an upgrade. */
export function comparisons(value: unknown, focus: string | null): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter(
        (id): id is string =>
          typeof id === 'string' && id.trim().length > 0 && id !== focus,
      ),
    ),
  ];
}

export function restoreComparisons(raw: string | null, focus: string | null) {
  try {
    return comparisons(JSON.parse(raw ?? '[]'), focus);
  } catch {
    return [];
  }
}
