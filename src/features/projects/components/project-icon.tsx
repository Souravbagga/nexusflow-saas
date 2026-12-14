import { cn } from "@/lib/utils";
import { colorClasses, type ProjectColor } from "../constants";

/** A rounded tile with the project's first letter in its colour. */
export function ProjectIcon({
  name,
  color,
  size = "default",
  className,
}: {
  name: string;
  color: ProjectColor;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-md font-semibold uppercase",
        colorClasses[color].soft,
        size === "sm" && "size-5 text-[10px]",
        size === "default" && "size-8 text-[13px]",
        size === "lg" && "size-10 text-base",
        className,
      )}
    >
      {name.trim().charAt(0) || "?"}
    </span>
  );
}
