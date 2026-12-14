import type { ComponentProps } from "react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { displayName } from "@/lib/format/display-name";
import { initials } from "@/lib/format/initials";
import { cn } from "@/lib/utils";

type PersonLike = { id: string; fullName: string; email: string; avatarUrl: string | null };

type PersonAvatarProps = Omit<ComponentProps<typeof Avatar>, "children"> & { person: PersonLike };

export function PersonAvatar({ person, size = "default", className, ...props }: PersonAvatarProps) {
  return (
    <Avatar size={size} className={className} {...props}>
      {person.avatarUrl ? <AvatarImage src={person.avatarUrl} alt="" /> : null}
      <AvatarFallback
        className={cn(
          "bg-surface-raised font-medium text-foreground",
          size === "sm" ? "group-data-[size=sm]/avatar:text-[9px]" : size === "lg" ? "text-sm" : "text-[11px]",
        )}
      >
        {initials(displayName(person))}
      </AvatarFallback>
    </Avatar>
  );
}

/** Overlapping avatars with a "+N" for the rest. Names show on hover. */
export function AvatarStack({ people, max = 4 }: { people: PersonLike[]; max?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <AvatarGroup className="-space-x-1 *:data-[slot=avatar]:ring-surface">
      {shown.map((person) => (
        <Tooltip key={person.id}>
          <TooltipTrigger asChild>
            <PersonAvatar person={person} size="sm" />
          </TooltipTrigger>
          <TooltipContent>{displayName(person)}</TooltipContent>
        </Tooltip>
      ))}
      {rest > 0 ? (
        <AvatarGroupCount className="size-6 text-[10px] ring-surface">+{rest}</AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  );
}
