export function readEnv(value: string | undefined) {
  if (!value) return undefined;

  let next = value.trim();
  if (
    (next.startsWith('"') && next.endsWith('"')) ||
    (next.startsWith("'") && next.endsWith("'"))
  ) {
    next = next.slice(1, -1).trim();
  }

  return next || undefined;
}
