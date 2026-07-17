import { History } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/format";
import type { RecentActivityItem } from "@/modules/dashboard/queries";

export function RecentActivity({ items }: { items: RecentActivityItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={History}
            title="No activity yet"
            description="Actions across the company will show up here."
            className="border-none py-8"
          />
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 text-sm">
                <div className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-foreground">
                    {item.userName && (
                      <span className="font-medium">{item.userName} </span>
                    )}
                    {item.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {timeAgo(item.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
