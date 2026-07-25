"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FollowUpStatus, Ticket } from "@/lib/types";
import { FollowUpStatusBadge } from "./status-badge";

interface DayEvents {
  checkIns: Ticket[];
  followUps: { ticket: Ticket; sequence: number; status: FollowUpStatus }[];
}

export function CalendarView({ tickets }: { tickets: Ticket[] }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());

  const eventsByDay = useMemo(() => {
    const map = new Map<string, DayEvents>();
    const ensure = (key: string) => {
      if (!map.has(key)) map.set(key, { checkIns: [], followUps: [] });
      return map.get(key)!;
    };
    for (const ticket of tickets) {
      ensure(ticket.checkIn).checkIns.push(ticket);
      for (const f of ticket.followUps) {
        ensure(f.scheduledDate).followUps.push({ ticket, sequence: f.sequence, status: f.status });
      }
    }
    return map;
  }, [tickets]);

  const days = useMemo(() => {
    const start = startOfWeek(month);
    const end = endOfWeek(endOfMonth(month));
    return eachDayOfInterval({ start, end });
  }, [month]);

  const selectedKey = format(selected, "yyyy-MM-dd");
  const selectedEvents = eventsByDay.get(selectedKey);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="shadow-sm lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{format(month, "MMMM yyyy")}</CardTitle>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setMonth((m) => subMonths(m, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setMonth((m) => addMonths(m, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-xs font-medium text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="bg-muted/60 px-2 py-1.5 text-center">
                {d}
              </div>
            ))}
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const events = eventsByDay.get(key);
              const pendingCount = events?.followUps.filter((f) => f.status === "pending").length ?? 0;
              const missedCount = events?.followUps.filter((f) => f.status === "missed").length ?? 0;
              const doneCount = events?.followUps.filter((f) => f.status === "done").length ?? 0;
              return (
                <button
                  key={key}
                  onClick={() => setSelected(day)}
                  className={cn(
                    "flex min-h-24 flex-col items-start gap-1 bg-background p-1.5 text-left transition-colors hover:bg-accent",
                    !isSameMonth(day, month) && "text-muted-foreground/40",
                    isSameDay(day, selected) && "ring-2 ring-inset ring-primary"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isToday(day) && "bg-primary text-primary-foreground font-semibold"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  <div className="flex w-full flex-1 flex-col gap-0.5 overflow-hidden">
                    {events?.checkIns.slice(0, 2).map((t) => (
                      <span
                        key={t.id}
                        className="flex items-center gap-1 truncate rounded bg-indigo-50 px-1 py-0.5 text-[10px] text-indigo-700"
                      >
                        <LogIn className="h-2.5 w-2.5 shrink-0" />
                        {t.ticketNumber}
                      </span>
                    ))}
                    <div className="mt-auto flex gap-1">
                      {pendingCount > 0 && (
                        <span className="rounded bg-amber-100 px-1 text-[10px] text-amber-700">
                          {pendingCount} due
                        </span>
                      )}
                      {doneCount > 0 && (
                        <span className="rounded bg-emerald-100 px-1 text-[10px] text-emerald-700">
                          {doneCount} done
                        </span>
                      )}
                      {missedCount > 0 && (
                        <span className="rounded bg-red-100 px-1 text-[10px] text-red-700">
                          {missedCount} missed
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">{format(selected, "EEEE, MMM d")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!selectedEvents || (selectedEvents.checkIns.length === 0 && selectedEvents.followUps.length === 0) ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled for this day.</p>
          ) : (
            <>
              {selectedEvents.checkIns.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Check-ins
                  </p>
                  <div className="space-y-1.5">
                    {selectedEvents.checkIns.map((t) => (
                      <div key={t.id} className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm">
                        <span className="font-medium">{t.ticketNumber}</span>
                        <span className="text-muted-foreground">{t.clientName ?? t.location ?? ""}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedEvents.followUps.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Follow-ups
                  </p>
                  <div className="space-y-1.5">
                    {selectedEvents.followUps.map((f, i) => (
                      <div
                        key={`${f.ticket.id}-${i}`}
                        className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm"
                      >
                        <span className="font-medium">
                          {f.ticket.ticketNumber} <span className="text-muted-foreground">#{f.sequence}</span>
                        </span>
                        <FollowUpStatusBadge status={f.status} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
