"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps, ReactNode } from "react";
import { Button, cn, type ButtonVariant } from "@/components/ui";
import type { FormState } from "@/lib/validation";

const control =
  "w-full rounded-xl border border-line bg-surface-2 px-3.5 text-fg placeholder:text-faint transition-colors hover:border-line-strong focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 aria-[invalid=true]:border-danger/60";

export function Field({
  label,
  name,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={name} className="text-[13px] font-medium text-fg/90">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

type FieldProps = { name: string; state?: FormState; label: string; hint?: string; className?: string };

function fieldA11y(name: string, state?: FormState) {
  const err = state?.fieldErrors?.[name];
  return { id: name, name, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${name}-error` : undefined };
}

export function TextField({
  name,
  state,
  label,
  hint,
  className,
  defaultValue,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  return (
    <Field label={label} name={name} error={state?.fieldErrors?.[name]} hint={hint} className={className}>
      <input
        className={cn(control, "h-11 md:h-10")}
        defaultValue={state?.values?.[name] ?? defaultValue}
        {...fieldA11y(name, state)}
        {...props}
      />
    </Field>
  );
}

export function TextArea({
  name,
  state,
  label,
  hint,
  className,
  defaultValue,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  return (
    <Field label={label} name={name} error={state?.fieldErrors?.[name]} hint={hint} className={className}>
      <textarea
        className={cn(control, "min-h-24 py-2.5 leading-relaxed")}
        defaultValue={state?.values?.[name] ?? defaultValue}
        {...fieldA11y(name, state)}
        {...props}
      />
    </Field>
  );
}

export function SelectField({
  name,
  state,
  label,
  hint,
  className,
  defaultValue,
  options,
  placeholder,
  ...props
}: FieldProps &
  Omit<ComponentProps<"select">, "name"> & {
    options: Array<{ value: string; label: string }>;
    placeholder?: string;
  }) {
  return (
    <Field label={label} name={name} error={state?.fieldErrors?.[name]} hint={hint} className={className}>
      <select
        className={cn(control, "h-11 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9 md:h-10")}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a93a1' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        defaultValue={state?.values?.[name] ?? defaultValue}
        {...fieldA11y(name, state)}
        {...props}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Salvando…",
  variant = "primary",
  className,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending} className={className} size="lg">
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function FormMessage({ state }: { state?: FormState }) {
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success">
        {state.message}
      </p>
    );
  return null;
}
