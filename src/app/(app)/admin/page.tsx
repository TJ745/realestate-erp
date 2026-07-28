import { Building2, Clock, DoorOpen, Globe2, MapPinned } from "lucide-react";
import Link from "next/link";

import { StatCard } from "@/components/stat-card";
import { getAccessRequestCounts } from "@/modules/admin/queries";
import { getPlatformStats } from "@/modules/public-site/queries";

export default async function AdminOverviewPage() {
  const [stats, requestCounts] = await Promise.all([
    getPlatformStats(),
    getAccessRequestCounts(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide stats across every company.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/requests">
          <StatCard
            icon={Clock}
            label="Pending requests"
            value={requestCounts.PENDING}
            color="slate"
          />
        </Link>
        <StatCard
          icon={Building2}
          label="Agencies on the platform"
          value={stats.companies}
          color="slate"
        />
        <StatCard
          icon={DoorOpen}
          label="Units managed"
          value={stats.managedUnits}
          color="slate"
        />
        <StatCard
          icon={Globe2}
          label="Live public listings"
          value={stats.publishedUnits}
          color="slate"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          icon={MapPinned}
          label="Cities covered"
          value={stats.cityCount}
          color="slate"
        />
      </div>
    </div>
  );
}
