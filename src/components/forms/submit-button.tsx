import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SubmitButtonProps = {
  pending: boolean;
  pendingLabel: string;
  children: ReactNode;
  /** "block" fills the form width (auth pages); "inline" sits in a settings row. */
  layout?: "block" | "inline";
  disabled?: boolean;
  className?: string;
};

export function SubmitButton({
  pending,
  pendingLabel,
  children,
  layout = "block",
  disabled,
  className,
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      size={layout === "block" ? "lg" : "default"}
      className={cn(layout === "block" && "w-full", className)}
      disabled={pending || disabled}
      aria-busy={pending}
    >
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
