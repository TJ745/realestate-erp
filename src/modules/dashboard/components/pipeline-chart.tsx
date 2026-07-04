"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

// Ordinal blue ramp (light→dark = stage order), validated on #171717:
// monotone lightness, all gaps ≥0.06, dark end 2.21:1.
const STAGE_RAMP = ["#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95"];

const chartConfig = {
  count: { label: "Leads" },
} satisfies ChartConfig;

export function PipelineChart({
  data,
}: {
  data: { stage: string; count: number }[];
}) {
  return (
    <ChartContainer config={chartConfig} className="h-56 w-full">
      <BarChart data={data} margin={{ top: 20, left: 4, right: 4 }}>
        <CartesianGrid vertical={false} strokeWidth={1} />
        <XAxis
          dataKey="stage"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          className="text-xs"
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
          {data.map((entry, index) => (
            <Cell
              key={entry.stage}
              fill={STAGE_RAMP[index % STAGE_RAMP.length]}
            />
          ))}
          <LabelList
            dataKey="count"
            position="top"
            className="fill-muted-foreground text-xs"
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
