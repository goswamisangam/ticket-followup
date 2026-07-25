import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, BellRing, Percent } from "lucide-react";
import type { DashboardStats } from "@/lib/derived";

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone: "blue" | "amber" | "red" | "emerald";
}) {
  const tones: Record<typeof tone, string> = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };
  return (
    <Card className="shadow-sm">
      <CardContent className="flex items-center gap-4 py-2">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-semibold leading-tight text-foreground">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function StatCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Active tickets" value={stats.activeTickets} icon={BellRing} tone="blue" />
      <StatCard label="Follow-ups due today" value={stats.dueToday} icon={AlertTriangle} tone="amber" />
      <StatCard label="Missed follow-ups (all time)" value={stats.missedTotal} icon={AlertTriangle} tone="red" />
      <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} icon={Percent} tone="emerald" />
    </div>
  );
}
