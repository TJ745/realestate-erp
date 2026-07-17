import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCENT, type ColorKey } from "@/lib/module-colors";
import { cn } from "@/lib/utils";

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  trend,
  color,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  /** Percentage change; sign determines up/down styling. */
  trend?: number | null;
  color: ColorKey;
  className?: string;
}) {
  const accent = ACCENT[color];

  return (
    <Card className={cn("border-l-4", accent.border, className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-lg",
            accent.iconBg,
          )}
        >
          <Icon className={cn("size-4.5", accent.icon)} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        {(trend !== undefined && trend !== null) || hint ? (
          <div className="mt-1 flex items-center gap-1.5">
            {trend !== undefined && trend !== null && trend !== 0 && (
              <span
                className={cn(
                  "flex items-center gap-0.5 text-xs font-medium",
                  trend > 0 ? "text-green-400" : "text-red-400",
                )}
              >
                {trend > 0 ? (
                  <TrendingUp className="size-3" />
                ) : (
                  <TrendingDown className="size-3" />
                )}
                {Math.abs(trend)}%
              </span>
            )}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
