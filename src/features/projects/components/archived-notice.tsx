"use client";

import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import { setProjectArchived } from "../actions";

export function ArchivedNotice({ projectId, canRestore }: { projectId: string; canRestore: boolean }) {
  const { isPending, run } = useActionToast();
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2.5 text-[13px]">
        <Archive className="mt-0.5 size-4 shrink-0 text-warning" />
        <span>
          <span className="font-medium">This project is archived.</span>{" "}
          <span className="text-muted-foreground">It’s hidden from the active list and kept for reference.</span>
        </span>
      </p>
      {canRestore ? (
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => run(() => setProjectArchived(projectId, false))}
        >
          {isPending ? "Restoring…" : "Restore project"}
        </Button>
      ) : null}
    </div>
  );
}
