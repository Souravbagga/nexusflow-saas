import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import type { FormFeedbackState } from "@/hooks/use-action-submit";

/**
 * Footer text of a settings card: a quiet "Saved" after success, otherwise
 * the card's usual hint. Errors are shown in the card body instead, next to
 * what needs fixing.
 */
export function FooterStatus({
  feedback,
  note,
}: {
  feedback: FormFeedbackState | null;
  note: ReactNode;
}) {
  if (feedback?.type === "success") {
    return (
      <span role="status" className="inline-flex items-center gap-1.5 text-success">
        <CircleCheck className="size-3.5" />
        {feedback.message}
      </span>
    );
  }
  return note;
}

/** Only error feedback, for the card body. */
export function errorOnly(feedback: FormFeedbackState | null): FormFeedbackState | null {
  return feedback?.type === "error" ? feedback : null;
}
