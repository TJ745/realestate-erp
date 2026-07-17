"use client";

import {
  Building,
  Contact,
  DoorOpen,
  FileText,
  Handshake,
  LogOut,
  Search,
  Target,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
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
import { globalSearch, type GlobalSearchResult } from "@/modules/search/actions";

const RESULT_ICONS: Record<GlobalSearchResult["type"], LucideIcon> = {
  contact: Contact,
  lead: Target,
  vendor: Truck,
  building: Building,
  unit: DoorOpen,
  lease: FileText,
  sale: Handshake,
  ticket: Wrench,
};

/**
 * Global command palette (⌘K / Ctrl+K). Below 2 characters it lists nav
 * shortcuts (filtered client-side by title); at 2+ it switches to a
 * debounced search across contacts, leads, vendors, properties, units,
 * leases, sales, and maintenance tickets. `shouldFilter={false}` on the
 * underlying Command root because both branches already do their own
 * filtering — cmdk's built-in fuzzy match would otherwise re-filter
 * (and can hide) results a second time.
 */
export function CommandPalette({ permissions }: { permissions: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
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

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setSearching(false);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      const result = await globalSearch({ query: trimmed });
      setSearching(false);
      if (result.ok) setResults(result.data);
    }, 250);
    return () => clearTimeout(handle);
  }, [query]);

  const runCommand = useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  const isSearchMode = query.trim().length >= 2;
  const filteredSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          !item.soon &&
          item.title.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((section) => section.items.length > 0);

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
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        commandProps={{ shouldFilter: false }}
      >
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search contacts, leads, vendors, leases…"
        />
        <CommandList>
          {isSearchMode ? (
            <>
              {!searching && results.length === 0 && (
                <CommandEmpty>No matching records found.</CommandEmpty>
              )}
              {results.length > 0 && (
                <CommandGroup heading="Results">
                  {results.map((result) => {
                    const Icon = RESULT_ICONS[result.type];
                    return (
                      <CommandItem
                        key={`${result.type}-${result.id}`}
                        onSelect={() =>
                          runCommand(() => router.push(result.href))
                        }
                      >
                        <Icon className="size-4" />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">{result.title}</span>
                          {result.subtitle && (
                            <span className="truncate text-xs text-muted-foreground">
                              {result.subtitle}
                            </span>
                          )}
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
            </>
          ) : (
            <>
              {filteredSections.length === 0 && (
                <CommandEmpty>No results found.</CommandEmpty>
              )}
              {filteredSections.map((section, index) => (
                <div key={section.label}>
                  {index > 0 && <CommandSeparator />}
                  <CommandGroup heading={section.label}>
                    {section.items.map((item) => (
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
                  onSelect={() => runCommand(() => router.push("/profile"))}
                >
                  <Contact className="size-4" />
                  Profile settings
                </CommandItem>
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
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
