"use client";

import { ChevronsUpDown, UserPlus } from "lucide-react";
import { useState } from "react";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { roleLabels } from "@/features/workspaces/roles";
import { displayName } from "@/lib/format/display-name";
import type { Person } from "../types";

type MemberPickerProps = {
  people: Person[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** Shown on the button when nothing is selected. */
  placeholder?: string;
  /** Shown when there is nobody to pick. */
  emptyLabel?: string;
  disabled?: boolean;
  id?: string;
};

/** Searchable multi-select of workspace members. */
export function MemberPicker({
  people,
  value,
  onChange,
  placeholder = "Add people",
  emptyLabel = "Nobody else is in this workspace yet",
  disabled,
  id,
}: MemberPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = people.filter((person) => value.includes(person.id));

  function toggle(personId: string) {
    onChange(value.includes(personId) ? value.filter((v) => v !== personId) : [...value, personId]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || people.length === 0}
          className="h-auto min-h-9 w-full justify-between px-3 py-1.5 font-normal"
        >
          {selected.length === 0 ? (
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <UserPlus className="size-4 shrink-0" />
              <span className="truncate">{people.length === 0 ? emptyLabel : placeholder}</span>
            </span>
          ) : (
            <span className="flex flex-wrap gap-1">
              {selected.map((person) => (
                <span
                  key={person.id}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-surface-raised py-0.5 pr-2 pl-0.5 text-xs"
                >
                  <PersonAvatar person={person} size="sm" />
                  {displayName(person)}
                </span>
              ))}
            </span>
          )}
          <ChevronsUpDown className="ml-2 size-4 shrink-0 text-subtle" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Search by name or email…" />
          <CommandList>
            <CommandEmpty>No one matches.</CommandEmpty>
            <CommandGroup>
              {people.map((person) => {
                const isSelected = value.includes(person.id);
                return (
                  <CommandItem
                    key={person.id}
                    value={`${person.fullName} ${person.email}`}
                    onSelect={() => toggle(person.id)}
                    data-checked={isSelected}
                    className="gap-2.5 data-[checked=true]:*:[svg]:text-primary"
                  >
                    <PersonAvatar person={person} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px]">{displayName(person)}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {person.email} · {roleLabels[person.workspaceRole]}
                      </span>
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
