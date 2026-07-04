"use client";

import { LogOut, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { authClient } from "@/lib/auth/auth-client";
import { filterNavSections } from "@/components/layout/nav-config";

/**
 * Global command palette (⌘K / Ctrl+K). Renders its own trigger button so
 * open state stays local. Module-specific commands and global record search
 * plug in here as modules ship.
 */
export function CommandPalette({ permissions }: { permissions: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const sections = filterNavSections(permissions);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const runCommand = useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 w-full max-w-56 justify-start gap-2 text-muted-foreground sm:w-56"
        onClick={() => setOpen(true)}
      >
        <Search className="size-4" />
        <span className="flex-1 text-left text-sm">Search…</span>
        <kbd className="pointer-events-none hidden select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium sm:inline-flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {sections.map((section, index) => (
            <div key={section.label}>
              {index > 0 && <CommandSeparator />}
              <CommandGroup heading={section.label}>
                {section.items
                  .filter((item) => !item.soon)
                  .map((item) => (
                    <CommandItem
                      key={item.href}
                      onSelect={() =>
                        runCommand(() => router.push(item.href))
                      }
                    >
                      <item.icon className="size-4" />
                      {item.title}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </div>
          ))}
          <CommandSeparator />
          <CommandGroup heading="Account">
            <CommandItem
              onSelect={() =>
                runCommand(async () => {
                  await authClient.signOut();
                  router.push("/sign-in");
                  router.refresh();
                })
              }
            >
              <LogOut className="size-4" />
              Sign out
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
