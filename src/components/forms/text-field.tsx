"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Rendered at the right of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
  /** Fixed text shown inside the field before the value, e.g. "/w/". */
  inputPrefix?: string;
  /** Keep the label for screen readers only, when a card title already says it. */
  hideLabel?: boolean;
};

/**
 * Labelled input with accessible error wiring (aria-invalid, aria-describedby).
 * Password fields get a show/hide toggle.
 */
export function TextField({
  label,
  error,
  hint,
  labelAction,
  inputPrefix,
  hideLabel,
  type = "text",
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ");

  return (
    <Field data-invalid={error ? true : undefined} className="gap-1.5">
      {hideLabel ? (
        <FieldLabel htmlFor={id} className="sr-only">
          {label}
        </FieldLabel>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={id} className="text-[13px]">
            {label}
          </FieldLabel>
          {labelAction}
        </div>
      )}

      {inputPrefix ? (
        <div className="flex h-9 items-center rounded-lg border border-input transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-disabled:cursor-not-allowed has-disabled:opacity-50 dark:bg-input/30">
          <span className="pl-2.5 text-sm text-muted-foreground select-none" aria-hidden="true">
            {inputPrefix}
          </span>
          <input
            id={id}
            type={type}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            className={cn(
              "h-full min-w-0 flex-1 bg-transparent pr-2.5 pl-0.5 text-base outline-none md:text-sm",
              className,
            )}
            {...inputProps}
          />
        </div>
      ) : (
        <div className="relative">
          <Input
            id={id}
            type={isPassword && revealed ? "text" : type}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            className={cn("h-9", isPassword && "pr-9", className)}
            {...inputProps}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setRevealed((value) => !value)}
              aria-label={revealed ? "Hide password" : "Show password"}
              aria-pressed={revealed}
              className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-lg text-subtle transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          ) : null}
        </div>
      )}

      {error ? (
        <FieldError id={errorId} className="text-xs">
          {error}
        </FieldError>
      ) : hint ? (
        <FieldDescription id={hintId} className="text-xs">
          {hint}
        </FieldDescription>
      ) : null}
    </Field>
  );
}
