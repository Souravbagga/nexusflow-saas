import { Archive } from "lucide-react";
import { cn } from "@/lib/utils";
import { statusMeta, type ProjectStatus } from "../constants";

export function ProjectStatusBadge({
  status,
  archived,
  className,
}: {
  status: ProjectStatus;
  archived?: boolean;
  className?: string;
}) {
  if (archived) {
    return (
      <span
        className={cn(
          "inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] font-medium text-muted-foreground",
          className,
        )}
      >
        <Archive className="size-3" />
        Archived
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium text-muted-foreground",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", statusMeta[status].dot)} />
      {statusMeta[status].label}
    </span>
  );
}
