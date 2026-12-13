"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { WorkspaceSummary } from "@/features/workspaces/types";
import { SidebarContent } from "./app-sidebar";

export function MobileNav({
  workspace,
  workspaces,
}: {
  workspace: string;
  workspaces: WorkspaceSummary[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Open navigation">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-72 gap-0 border-sidebar-border bg-sidebar p-0"
      >
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <SheetDescription className="sr-only">Workspace navigation</SheetDescription>
        <SidebarContent
          workspace={workspace}
          workspaces={workspaces}
          forceExpanded
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}
