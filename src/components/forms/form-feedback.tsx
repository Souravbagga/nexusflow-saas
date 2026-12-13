import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { FormFeedbackState } from "@/hooks/use-action-submit";

/** Form-level result banner. role="alert" makes screen readers announce it. */
export function FormFeedback({ feedback }: { feedback: FormFeedbackState | null }) {
  if (!feedback) return null;
  const isError = feedback.type === "error";

  return (
    <Alert
      variant={isError ? "destructive" : "default"}
      className={cn(
        "text-[13px]",
        isError ? "border-danger/30 bg-danger/8" : "border-success/30 bg-success/8",
      )}
    >
      {isError ? <CircleAlert /> : <CircleCheck className="text-success!" />}
      <AlertDescription className={isError ? undefined : "text-foreground"}>
        {feedback.message}
      </AlertDescription>
    </Alert>
  );
}
