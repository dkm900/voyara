import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "gold"
  | "dark"
  | "light"
  | "outline"
  | "outline-light"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-tight transition-colors duration-300 select-none disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral";

const variants: Record<ButtonVariant, string> = {
  gold: "bg-coral text-paper hover:bg-coral-light shadow-coral focus-visible:outline-coral",
  dark: "bg-surface text-paper hover:bg-surface-2 shadow-card focus-visible:outline-line",
  light: "bg-night text-paper hover:bg-surface shadow-card focus-visible:outline-paper",
  outline:
    "border border-line/25 text-paper hover:border-line hover:bg-surface hover:text-paper",
  "outline-light":
    "border border-paper/35 text-paper hover:border-paper hover:bg-night hover:text-paper",
  ghost: "text-paper hover:bg-surface/8",
  danger: "bg-danger text-white hover:bg-danger/90",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-8 text-[0.95rem]",
};

export function buttonStyles(
  variant: ButtonVariant = "gold",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

