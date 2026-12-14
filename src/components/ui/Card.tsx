import { cn } from "@/lib/utils";

/* -------------------------------- Badge -------------------------------- */

type BadgeTone = "gold" | "dark" | "light" | "success" | "danger" | "info" | "muted";

const tones: Record<BadgeTone, string> = {
  gold: "bg-coral/15 text-coral-dark border-coral/30",
  dark: "bg-surface text-paper border-line",
  light: "bg-night-2 text-paper-2 border-line/10",
  success: "bg-success/12 text-success border-success/30",
  danger: "bg-danger/12 text-danger border-danger/30",
  info: "bg-teal/12 text-teal border-teal/30",
  muted: "bg-surface/6 text-muted border-line/10",
};

export function Badge({
  children,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.7rem] font-semibold tracking-wide uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------- Divider ------------------------------- */

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  tone = "light",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-12 max-w-3xl md:mb-16",
        align === "center" ? "mx-auto text-center" : "text-left",
        className,
      )}
    >
      {eyebrow && (
        <p
          className={cn(
            "eyebrow mb-4 text-coral",
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "display display-cinematic text-[clamp(2rem,4.4vw,3.4rem)]",
          "text-paper",
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed md:text-lg",
            tone === "light" ? "text-muted" : "text-muted",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/* ------------------------------ Skeletons ------------------------------ */

export function Skeleton({
  className,
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "skeleton rounded-xl",
        dark && "skeleton-dark",
        className,
      )}
      aria-hidden
    />
  );
}

/* ----------------------------- Empty state ----------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  dark = false,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-16 text-center",
        dark
          ? "border-paper/15 bg-surface-2 text-paper"
          : "border-line/15 bg-night-2 text-paper",
      )}
    >
      {icon && (
        <div
          className={cn(
            "mb-4 rounded-full p-4",
            dark ? "bg-surface/8 text-coral" : "bg-surface/6 text-coral-dark",
          )}
        >
          {icon}
        </div>
      )}
      <h3 className="display text-xl font-semibold">{title}</h3>
      {description && (
        <p
          className={cn(
            "mt-2 max-w-md text-sm leading-relaxed",
            dark ? "text-muted" : "text-muted",
          )}
        >
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
