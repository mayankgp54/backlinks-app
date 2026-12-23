import { cn } from "@/lib/cn";

const variants = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-primary/60",
  accent:
    "bg-accent-hover text-white hover:bg-accent-hover/90 disabled:bg-accent/60",
  secondary:
    "border border-border bg-card text-foreground hover:bg-muted disabled:opacity-60",
  ghost: "text-foreground hover:bg-muted disabled:opacity-60",
  danger:
    "bg-error text-error-foreground hover:bg-error/90 disabled:bg-error/60",
} as const;

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
} as const;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
      suppressHydrationWarning
      {...props}
    />
  );
}
