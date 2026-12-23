export function SiteLink({
  name,
  url,
  domain,
}: {
  name?: string | null;
  url?: string | null;
  domain?: string | null;
}) {
  const label = name ?? domain ?? "Website";
  if (!url) {
    return <span>{label}</span>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary hover:underline"
    >
      {label}
      {domain ? (
        <span className="ml-1 font-normal text-muted-foreground">({domain})</span>
      ) : null}
    </a>
  );
}
