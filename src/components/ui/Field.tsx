"use client";

import { cn } from "@/lib/utils";
import { forwardRef, useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const controlBase =
  "w-full rounded-xl border bg-surface px-4 text-sm text-paper placeholder:text-muted transition-all duration-200 outline-none focus:border-coral focus:ring-4 focus:ring-coral/15 disabled:bg-night-2 disabled:text-muted";

const controlOk = "border-line/12 hover:border-line/25";
const controlErr = "border-danger/70 focus:border-danger focus:ring-danger/15";

type FieldShellProps = {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
  className?: string;
};

/** Label + control + error scaffold used by every form control. */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: FieldShellProps) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label
          htmlFor={id}
          className="text-[0.78rem] font-semibold tracking-wide text-paper-2 uppercase"
        >
          {label}
          {required && <span className="ml-1 text-danger">*</span>}
        </label>
      )}
      {children(id)}
      {error ? (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, className, required, ...rest },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(id) => (
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            required={required}
            aria-invalid={!!error}
            className={cn(
              controlBase,
              error ? controlErr : controlOk,
              icon ? "pl-10" : "",
              className,
            )}
            {...rest}
          />
        </div>
      )}
    </Field>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  error?: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, options, placeholder, className, required, ...rest },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(id) => (
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={!!error}
          className={cn(controlBase, error ? controlErr : controlOk, "cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2214%22 height=%2214%22 fill=%22none%22 stroke=%22%235d688a%22 stroke-width=%222%22><path d=%22M3 5l4 4 4-4%22/></svg>')] bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10", className)}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, hint, error, className, required, ...rest }, ref) {
    return (
      <Field label={label} hint={hint} error={error} required={required}>
        {(id) => (
          <textarea
            ref={ref}
            id={id}
            required={required}
            aria-invalid={!!error}
            className={cn(
              controlBase,
              error ? controlErr : controlOk,
              "min-h-28 resize-y py-3 leading-relaxed",
              className,
            )}
            {...rest}
          />
        )}
      </Field>
    );
  },
);
