import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal/30 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-charcoal text-cream hover:bg-charcoal/90",
        secondary:
          "border border-charcoal/15 bg-white text-charcoal hover:bg-charcoal/5",
        ghost: "text-charcoal hover:bg-charcoal/5",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline:
          "border border-charcoal/20 bg-transparent text-charcoal hover:bg-charcoal/5",
        link: "text-charcoal underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-[12px]",
        lg: "h-10 px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  fullWidth?: boolean;
}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        buttonVariants({ variant, size }),
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}

// Keep backward-compatible helper used by storefront + admin panel
export function buttonStyles({
  variant = "primary",
  fullWidth = false,
  className,
}: {
  variant?: "primary" | "secondary" | "ghost";
  fullWidth?: boolean;
  className?: string;
}) {
  const map = {
    primary: "default",
    secondary: "secondary",
    ghost: "ghost",
  } as const;
  return cn(
    buttonVariants({ variant: map[variant] }),
    fullWidth && "w-full",
    className,
  );
}
