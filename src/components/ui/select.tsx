import { cn } from "@/lib/cn";

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground disabled:cursor-not-allowed disabled:bg-muted",
        "aria-invalid:border-error",
        className,
      )}
      suppressHydrationWarning
      {...props}
    >
      {children}
    </select>
  );
}
