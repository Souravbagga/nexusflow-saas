"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { primaryNav, workspaceHref, workspaceNav } from "@/config/navigation";

const SEQUENCE_TIMEOUT_MS = 1000;

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return (
    !!el &&
    (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))
  );
}

/** "G" then a letter jumps to a section, e.g. G → P opens Projects. */
export function useNavigationShortcuts(workspace: string) {
  const router = useRouter();

  useEffect(() => {
    const items = [...primaryNav, ...workspaceNav].filter((item) => item.shortcut);
    let armedAt = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }
      const key = event.key.toUpperCase();

      if (armedAt && Date.now() - armedAt < SEQUENCE_TIMEOUT_MS) {
        armedAt = 0;
        const match = items.find((item) => item.shortcut === key);
        if (match) {
          event.preventDefault();
          router.push(workspaceHref(workspace, match.segment));
        }
        return;
      }

      armedAt = key === "G" ? Date.now() : 0;
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, workspace]);
}
