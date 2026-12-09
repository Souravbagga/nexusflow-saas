"use client";

import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="px-4 py-16">
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        description={
          error.digest
            ? `We couldn’t load this page. Reference: ${error.digest}`
            : "We couldn’t load this page. Please try again."
        }
        action={
          <Button variant="outline" size="sm" onClick={reset}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
