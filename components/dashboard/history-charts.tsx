"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell } from "recharts";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Ticket } from "@/lib/types";
import { aggregateByDay, flattenHistory } from "@/lib/derived";

const outcomeConfig = {
  done: { label: "Done", color: "#0ca30c" },
  pending: { label: "Pending", color: "#fab219" },
  missed: { label: "Missed", color: "#d03b3b" },
} satisfies ChartConfig;

const statusColors: Record<string, string> = {
  active: "#2a78d6",
  confirmed: "#0ca30c",
  lost: "#d03b3b",
  cancelled: "#898781",
};

const statusConfig = {
  active: { label: "Active", color: statusColors.active },
  confirmed: { label: "Confirmed", color: statusColors.confirmed },
  lost: { label: "Lost", color: statusColors.lost },
  cancelled: { label: "Cancelled", color: statusColors.cancelled },
} satisfies ChartConfig;

export function HistoryCharts({ tickets }: { tickets: Ticket[] }) {
  const daily = useMemo(() => {
    const rows = flattenHistory(tickets);
    return aggregateByDay(rows).slice(-21).map((d) => ({
      ...d,
      label: format(parseISO(d.date), "MMM d"),
    }));
  }, [tickets]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { active: 0, confirmed: 0, lost: 0, cancelled: 0 };
    for (const t of tickets) counts[t.status] = (counts[t.status] ?? 0) + 1;
    return (["active", "confirmed", "lost", "cancelled"] as const).map((status) => ({
      status,
      label: statusConfig[status].label,
      count: counts[status] ?? 0,
    }));
  }, [tickets]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-5">
      <Card className="min-w-0 shadow-sm xl:col-span-3">
        <CardHeader>
          <CardTitle className="text-base">Follow-up outcomes by day</CardTitle>
        </CardHeader>
        <CardContent>
          {daily.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No follow-up activity yet.</p>
          ) : (
            <ChartContainer config={outcomeConfig} className="aspect-auto h-72 w-full min-w-0">
              <BarChart data={daily} barCategoryGap={6}>
                <CartesianGrid vertical={false} stroke="#e1e0d9" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} width={24} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="done" stackId="a" fill="var(--color-done)" radius={[0, 0, 4, 4]} />
                <Bar dataKey="pending" stackId="a" fill="var(--color-pending)" />
                <Bar dataKey="missed" stackId="a" fill="var(--color-missed)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0 shadow-sm xl:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Tickets by status</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={statusConfig} className="aspect-auto h-72 w-full min-w-0">
            <BarChart data={statusCounts} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid horizontal={false} stroke="#e1e0d9" />
              <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="label"
                tickLine={false}
                axisLine={false}
                fontSize={12}
                width={80}
              />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="count" radius={4}>
                {statusCounts.map((entry) => (
                  <Cell key={entry.status} fill={statusColors[entry.status]} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
