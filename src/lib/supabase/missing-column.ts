export function isMissingColumn(
  message: string | undefined,
  column: string,
) {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes(column.toLowerCase()) &&
    (lower.includes("does not exist") ||
      lower.includes("could not find") ||
      lower.includes("schema cache"))
  );
}
