"use client";

import { Plus } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { colorClasses, projectColors } from "@/features/projects/constants";
import { GENERIC_ERROR } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { createLabel } from "../actions";
import type { Label } from "../types";

type LabelPickerProps = {
  /** The trigger, e.g. a button showing the current labels. */
  children: ReactNode;
  labels: Label[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** When set, typing a new name offers "Create label". */
  createInWorkspaceId?: string;
  /** Called with a newly created label, so the caller can add it to its list. */
  onLabelCreated?: (label: Label) => void;
  disabled?: boolean;
};

/** Searchable multi-select of the workspace's labels. */
export function LabelPicker({
  children,
  labels,
  value,
  onChange,
  createInWorkspaceId,
  onLabelCreated,
  disabled,
}: LabelPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isCreating, startCreating] = useTransition();
  const trimmed = search.trim();
  const exists = labels.some((label) => label.name.toLowerCase() === trimmed.toLowerCase());

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  function create() {
    if (!createInWorkspaceId || !trimmed) return;
    // New labels cycle through the palette so neighbours differ.
    const color = projectColors[labels.length % projectColors.length];
    startCreating(async () => {
      try {
        const result = await createLabel(createInWorkspaceId, { name: trimmed, color });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        if (result.label) {
          onLabelCreated?.(result.label);
          onChange([...value, result.label.id]);
        }
        setSearch("");
      } catch {
        toast.error(GENERIC_ERROR);
      }
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput
            placeholder={createInWorkspaceId ? "Find or create a label…" : "Find a label…"}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>{createInWorkspaceId ? "Type a name to create a label." : "No labels yet."}</CommandEmpty>
            {labels.length > 0 ? (
              <CommandGroup>
                {labels.map((label) => (
                  <CommandItem
                    key={label.id}
                    value={label.name}
                    onSelect={() => toggle(label.id)}
                    data-checked={value.includes(label.id)}
                    className="data-[checked=true]:*:[svg]:text-primary"
                  >
                    <span className={cn("size-2 shrink-0 rounded-full", colorClasses[label.color].swatch)} />
                    <span className="truncate">{label.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {createInWorkspaceId && trimmed && !exists ? (
              <CommandGroup forceMount>
                <CommandItem forceMount value={`create ${trimmed}`} onSelect={create} disabled={isCreating}>
                  <Plus className="text-subtle" />
                  <span className="truncate">
                    {isCreating ? "Creating…" : <>Create label “{trimmed}”</>}
                  </span>
                </CommandItem>
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
