export function formatUtc(value: string | null | undefined) {
  if (!value) return "—";
  return `${value.replace("T", " ").slice(0, 16)} UTC`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
