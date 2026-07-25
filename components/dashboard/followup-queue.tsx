"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, TimerReset } from "lucide-react";
import type { QueueItem } from "@/lib/derived";
import { format, parseISO } from "date-fns";
import { isFollowUpDueNow } from "@/lib/scheduling";
import { useEffect, useState } from "react";

function formatWindow(time: string) {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return format(d, "h:mm a");
}

export function FollowUpQueue({
  items,
  maxFollowUps,
  onDone,
  onSnooze,
}: {
  items: QueueItem[];
  maxFollowUps: number;
  onDone: (item: QueueItem) => void;
  onSnooze: (item: QueueItem) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Today&apos;s follow-up queue</CardTitle>
        <Badge variant="secondary">{items.length} pending</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nothing left to follow up on today. 🎉
          </p>
        )}
        {items.map((item) => {
          const due = isFollowUpDueNow(item.followUp, now);
          return (
            <div
              key={item.followUp.id}
              className={`flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${
                due ? "border-amber-300 bg-amber-50/60" : "border-border"
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{item.ticket.ticketNumber}</span>
                  <Badge variant="outline" className="text-xs">
                    Follow-up {item.followUp.sequence} of {maxFollowUps}
                  </Badge>
                  {due && (
                    <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                      <Clock className="mr-1 h-3 w-3" /> Due now
                    </Badge>
                  )}
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {item.ticket.clientName ? `${item.ticket.clientName} · ` : ""}
                  {item.ticket.location ? `${item.ticket.location} · ` : ""}
                  Check-in {format(parseISO(item.ticket.checkIn), "MMM d")}
                  {" · "}
                  window {formatWindow(item.followUp.scheduledTime)}
                  {item.followUp.snoozeCount > 0 ? ` · snoozed ${item.followUp.snoozeCount}x` : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => onSnooze(item)} className="gap-1.5">
                  <TimerReset className="h-4 w-4" />
                  Snooze
                </Button>
                <Button size="sm" onClick={() => onDone(item)} className="gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Mark done
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
