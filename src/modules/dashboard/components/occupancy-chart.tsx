"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

// Single series (magnitude) — one hue, no legend; the title names it.
const chartConfig = {
  pct: { label: "Occupancy", color: "#3987e5" },
} satisfies ChartConfig;

export function OccupancyChart({
  data,
}: {
  data: { building: string; pct: number; occupied: number; units: number }[];
}) {
  return (
    <ChartContainer
      config={chartConfig}
      className="w-full"
      style={{ height: Math.max(160, data.length * 36 + 24) }}
    >
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 36 }}>
        <CartesianGrid horizontal={false} strokeWidth={1} />
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          dataKey="building"
          type="category"
          tickLine={false}
          axisLine={false}
          width={120}
          className="text-xs"
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, _name, item) =>
                `${value}% · ${item.payload.occupied}/${item.payload.units} units occupied`
              }
            />
          }
        />
        <Bar
          dataKey="pct"
          fill="var(--color-pct)"
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        >
          <LabelList
            dataKey="pct"
            position="right"
            formatter={(value) => `${value}%`}
            className="fill-muted-foreground text-xs"
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
