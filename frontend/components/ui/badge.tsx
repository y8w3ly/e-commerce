import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-charcoal/15 bg-charcoal/8 text-charcoal",
        secondary: "border-charcoal/10 bg-charcoal/5 text-charcoal/70",
        outline: "border-charcoal/20 text-charcoal",
        pending: "border-[#D7C4B1] bg-[#F7EFE5] text-charcoal",
        confirmed: "border-[#D7D1C7] bg-[#FAF6F0] text-charcoal",
        preparing: "border-[#CDBAA9] bg-[#F1E8DE] text-charcoal",
        shipped: "border-[#D4C5B6] bg-[#EEE5DB] text-charcoal",
        delivered: "border-charcoal/18 bg-charcoal text-cream",
        completed: "border-teal-200 bg-teal-50 text-teal-800",
        returned: "border-amber-200 bg-amber-50 text-amber-700",
        cancelled: "border-charcoal/10 bg-[#F4F1EC] text-charcoal/62",
        paid: "border-emerald-200 bg-emerald-50 text-emerald-800",
        unpaid: "border-orange-200 bg-orange-50 text-orange-700",
        published: "border-emerald-200 bg-emerald-50 text-emerald-800",
        draft: "border-charcoal/15 bg-white text-charcoal/60",
        archived: "border-charcoal/10 bg-charcoal/5 text-charcoal/40",
        active: "border-emerald-200 bg-emerald-50 text-emerald-800",
        inactive: "border-charcoal/10 bg-charcoal/5 text-charcoal/40",
        sale: "border-rose/20 bg-[#F8ECF0] text-rose",
        online: "border-blue-200 bg-blue-50 text-blue-700",
        instore: "border-purple-200 bg-purple-50 text-purple-700",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  tone?: "neutral" | "accent" | "dark" | "success";
}

export function Badge({ className, variant, tone, ...props }: BadgeProps) {
  if (tone) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-pill px-3 py-1 text-[11px] uppercase tracking-[0.18em]",
          tone === "neutral" && "bg-white/80 text-charcoal",
          tone === "accent" && "bg-rose text-white",
          tone === "dark" && "bg-charcoal text-white",
          tone === "success" && "bg-emerald-100 text-emerald-800",
          className,
        )}
        {...props}
      />
    );
  }
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
