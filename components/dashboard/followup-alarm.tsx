"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BellRing, CheckCircle2, TimerReset } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { QueueItem } from "@/lib/derived";
import { getDueNowQueue } from "@/lib/derived";
import type { Settings, Ticket } from "@/lib/types";

export function FollowUpAlarm({
  tickets,
  settings,
  onDone,
  onSnooze,
}: {
  tickets: Ticket[];
  settings: Settings;
  onDone: (item: QueueItem) => void;
  onSnooze: (item: QueueItem) => void;
}) {
  const [dueItems, setDueItems] = useState<QueueItem[]>([]);
  const alertedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (settings.notifyBrowser && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, [settings.notifyBrowser]);

  useEffect(() => {
    function tick() {
      const now = new Date();
      const due = getDueNowQueue(tickets, now);
      setDueItems(due);

      if (settings.notifyBrowser && typeof window !== "undefined" && "Notification" in window) {
        for (const item of due) {
          const key = `${item.followUp.id}:${item.followUp.nextPromptAt ?? "initial"}`;
          if (!alertedRef.current.has(key)) {
            alertedRef.current.add(key);
            if (Notification.permission === "granted") {
              new Notification(`Follow up: ${item.ticket.ticketNumber}`, {
                body: `Follow-up ${item.followUp.sequence} of ${settings.maxFollowUps}${
                  item.ticket.clientName ? ` · ${item.ticket.clientName}` : ""
                }`,
              });
            }
          }
        }
      }
    }

    tick();
    const interval = setInterval(tick, 10_000);
    return () => clearInterval(interval);
  }, [tickets, settings]);

  const current = dueItems[0];

  return (
    <Dialog open={!!current}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-amber-500" />
            Follow-up due
          </DialogTitle>
          <DialogDescription>
            {dueItems.length > 1
              ? `${dueItems.length} follow-ups need attention. Handle them one at a time.`
              : "This follow-up needs attention now, or it will keep snoozing every " +
                settings.snoozeMinutes +
                " minutes."}
          </DialogDescription>
        </DialogHeader>
        {current && (
          <div className="space-y-3 rounded-lg border bg-amber-50/60 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold">{current.ticket.ticketNumber}</span>
              <Badge variant="outline">
                Follow-up {current.followUp.sequence} of {settings.maxFollowUps}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {current.ticket.clientName ? `${current.ticket.clientName} · ` : ""}
              {current.ticket.location ? `${current.ticket.location} · ` : ""}
              Check-in {format(parseISO(current.ticket.checkIn), "MMM d, yyyy")}
            </p>
            {current.followUp.snoozeCount > 0 && (
              <p className="text-xs text-amber-700">Snoozed {current.followUp.snoozeCount}x already today</p>
            )}
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1 gap-1.5" onClick={() => onSnooze(current)}>
                <TimerReset className="h-4 w-4" />
                Snooze {settings.snoozeMinutes}m
              </Button>
              <Button className="flex-1 gap-1.5" onClick={() => onDone(current)}>
                <CheckCircle2 className="h-4 w-4" />
                Mark done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
