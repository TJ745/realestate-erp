"use client";

import {
  AlarmClock,
  Building,
  DoorOpen,
  Settings2,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
import { CashFlowChart } from "@/modules/dashboard/components/cash-flow-chart";
import { OccupancyChart } from "@/modules/dashboard/components/occupancy-chart";
import { PipelineChart } from "@/modules/dashboard/components/pipeline-chart";
import type { DashboardData } from "@/modules/dashboard/queries";

const WIDGETS = [
  { id: "kpis", label: "KPI tiles" },
  { id: "cashflow", label: "Cash flow" },
  { id: "pipeline", label: "Lead pipeline" },
  { id: "occupancy", label: "Occupancy by building" },
  { id: "agents", label: "Agent leaderboard" },
] as const;
type WidgetId = (typeof WIDGETS)[number]["id"];

const STORAGE_KEY = "dashboard.hiddenWidgets";

// Delta colors from the palette's chart-chrome table (dark surface).
const DELTA_UP = "#0ca30c";
const DELTA_DOWN = "#d03b3b";

export function DashboardGrid({
  data,
  currency,
  canCustomize,
}: {
  data: DashboardData;
  currency: string;
  canCustomize: boolean;
}) {
  const [hidden, setHidden] = useState<Set<WidgetId>>(new Set());

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setHidden(new Set(JSON.parse(stored) as WidgetId[]));
    } catch {
      // Corrupt preference — fall back to everything visible.
    }
  }, []);

  function toggle(id: WidgetId) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      return next;
    });
  }

  const show = (id: WidgetId) => !hidden.has(id);
  const { kpis } = data;

  const tiles: {
    title: string;
    value: string;
    hint?: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      title: "Revenue (this month)",
      value: formatMoney(kpis.revenueThisMonth, currency),
      icon: Wallet,
    },
    {
      title: "Rent collected (this month)",
      value: formatMoney(kpis.rentCollectedThisMonth, currency),
      icon: Wallet,
    },
    {
      title: "Occupancy",
      value: kpis.occupancyPct !== null ? `${kpis.occupancyPct}%` : "—",
      hint: `${kpis.vacantUnits} vacant unit${kpis.vacantUnits === 1 ? "" : "s"}`,
      icon: Building,
    },
    {
      title: "Vacant units",
      value: String(kpis.vacantUnits),
      icon: DoorOpen,
    },
    {
      title: "Expiring leases (90d)",
      value: String(kpis.expiringLeases),
      icon: AlarmClock,
    },
    {
      title: "Open maintenance",
      value: String(kpis.openMaintenance),
      icon: Wrench,
    },
    {
      title: "Active leads",
      value: String(kpis.activeLeads),
      icon: Target,
    },
    {
      title: "Sales completed (YTD)",
      value: formatMoney(kpis.salesCompletedYtd, currency),
      icon: Trophy,
    },
  ];

  return (
    <div className="space-y-6">
      {canCustomize && (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings2 className="size-4" />
                Customize
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Visible widgets</DropdownMenuLabel>
              {WIDGETS.map((widget) => (
                <DropdownMenuCheckboxItem
                  key={widget.id}
                  checked={show(widget.id)}
                  onCheckedChange={() => toggle(widget.id)}
                >
                  {widget.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {show("kpis") && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((tile) => (
            <Card key={tile.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {tile.title}
                </CardTitle>
                <tile.icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold">{tile.value}</div>
                {tile.title === "Revenue (this month)" &&
                kpis.growthPct !== null ? (
                  <p
                    className="flex items-center gap-1 text-xs font-medium"
                    style={{
                      color: kpis.growthPct >= 0 ? DELTA_UP : DELTA_DOWN,
                    }}
                  >
                    {kpis.growthPct >= 0 ? (
                      <TrendingUp className="size-3.5" />
                    ) : (
                      <TrendingDown className="size-3.5" />
                    )}
                    {kpis.growthPct >= 0 ? "+" : ""}
                    {kpis.growthPct}% vs last month
                  </p>
                ) : (
                  tile.hint && (
                    <p className="text-xs text-muted-foreground">{tile.hint}</p>
                  )
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {show("cashflow") && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">
                Cash flow — last 12 months
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CashFlowChart data={data.cashFlow} />
            </CardContent>
          </Card>
        )}
        {show("pipeline") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Open lead pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <PipelineChart data={data.pipeline} />
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {show("occupancy") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Occupancy by building
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.occupancy.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Add buildings and units to see occupancy.
                </p>
              ) : (
                <OccupancyChart data={data.occupancy} />
              )}
            </CardContent>
          </Card>
        )}
        {show("agents") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Agent leaderboard (YTD)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.agents.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No team activity yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agent</TableHead>
                      <TableHead className="text-right">Leads</TableHead>
                      <TableHead className="text-right">Won</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Closed value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.agents.map((agent) => (
                      <TableRow key={agent.agent}>
                        <TableCell className="font-medium">
                          {agent.agent}
                        </TableCell>
                        <TableCell className="text-right">
                          {agent.leads}
                        </TableCell>
                        <TableCell className="text-right">
                          {agent.won}
                        </TableCell>
                        <TableCell className="text-right">
                          {agent.deals}
                        </TableCell>
                        <TableCell className="text-right">
                          {agent.closedValue > 0
                            ? formatMoney(agent.closedValue, currency)
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
