import { cn } from "@/lib/utils";

export function Input({
  className,
  type,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full border border-charcoal/20 bg-white px-3 py-1 text-sm text-charcoal shadow-none transition-colors placeholder:text-charcoal/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-charcoal/40 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
