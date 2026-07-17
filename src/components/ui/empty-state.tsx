import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Canonical empty state — the dashed-border + icon + heading/subtext shape
 * already used (copy-pasted, slightly differently each time) across most
 * list pages. New/touched pages should use this instead of hand-rolling it.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center",
        className,
      )}
    >
      <Icon className="size-8 text-muted-foreground" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
