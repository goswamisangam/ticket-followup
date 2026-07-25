"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { BellRing, LogOut } from "lucide-react";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { computeStats, getTodaysQueue, type QueueItem } from "@/lib/derived";
import { updateFollowUp } from "@/lib/api-client";
import { SidebarNav } from "./sidebar-nav";
import { MobileTabBar } from "./mobile-tab-bar";
import type { DashboardTab } from "./nav-items";
import { StatCards } from "./stat-cards";
import { TicketFormDialog } from "./ticket-form-dialog";
import { FollowUpQueue } from "./followup-queue";
import { TicketsTable } from "./tickets-table";
import { CalendarView } from "./calendar-view";
import { HistoryCharts } from "./history-charts";
import { HistoryTable } from "./history-table";
import { SettingsPanel } from "./settings-panel";
import { GoogleCalendarCard } from "./google-calendar-card";
import { FollowUpAlarm } from "./followup-alarm";
import { toast } from "sonner";

export function DashboardShell() {
  const { tickets, settings, loading, refresh } = useDashboardData();
  const [tab, setTab] = useState<DashboardTab>("overview");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "settings") {
      setTab("settings");
    }
  }, []);

  const handleDone = useCallback(
    async (item: QueueItem) => {
      try {
        await updateFollowUp(item.ticket.id, item.followUp.id, "done");
        toast.success(`Follow-up ${item.followUp.sequence} for ${item.ticket.ticketNumber} marked done`);
        refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to update follow-up");
      }
    },
    [refresh]
  );

  const handleSnooze = useCallback(
    async (item: QueueItem) => {
      try {
        await updateFollowUp(item.ticket.id, item.followUp.id, "snooze");
        toast.info(`Snoozed ${item.ticket.ticketNumber} for ${settings?.snoozeMinutes ?? 20} minutes`);
        refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to snooze follow-up");
      }
    },
    [refresh, settings]
  );

  if (loading || !settings) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  const stats = computeStats(tickets, now);
  const queue = getTodaysQueue(tickets, now);

  return (
    <div className="flex min-h-screen flex-1 bg-background">
      <aside className="hidden w-56 shrink-0 border-r bg-sidebar md:flex md:flex-col">
        <div className="flex items-center gap-2 border-b px-4 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BellRing className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Followup Tracker</p>
            <p className="text-xs text-muted-foreground">Hotel ticket desk</p>
          </div>
        </div>
        <SidebarNav active={tab} onChange={setTab} />
        <button
          onClick={() => {
            fetch("/api/logout", { method: "POST" }).finally(() => {
              window.location.href = "/login";
            });
          }}
          className="mt-auto flex items-center gap-3 border-t px-3 py-3 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-4 md:px-6">
          <div className="flex items-center gap-2 md:block">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground md:hidden">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold md:text-xl">
                {tab === "overview" && "Overview"}
                {tab === "tickets" && "Tickets"}
                {tab === "calendar" && "Calendar"}
                {tab === "history" && "History"}
                {tab === "settings" && "Settings"}
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {format(now, "EEEE, MMMM d, yyyy · h:mm:ss a")}
              </p>
            </div>
          </div>
          <TicketFormDialog onCreated={refresh} />
        </header>

        <main className="flex-1 space-y-6 overflow-y-auto p-4 pb-24 md:p-6 md:pb-6">
          {tab === "overview" && (
            <>
              <StatCards stats={stats} />
              <FollowUpQueue
                items={queue}
                maxFollowUps={settings.maxFollowUps}
                onDone={handleDone}
                onSnooze={handleSnooze}
              />
            </>
          )}

          {tab === "tickets" && <TicketsTable tickets={tickets} onChanged={refresh} />}

          {tab === "calendar" && <CalendarView tickets={tickets} />}

          {tab === "history" && (
            <>
              <HistoryCharts tickets={tickets} />
              <HistoryTable tickets={tickets} />
            </>
          )}

          {tab === "settings" && (
            <div className="space-y-6">
              <SettingsPanel settings={settings} onSaved={refresh} />
              <GoogleCalendarCard />
            </div>
          )}
        </main>
      </div>

      <MobileTabBar active={tab} onChange={setTab} />
      <FollowUpAlarm tickets={tickets} settings={settings} onDone={handleDone} onSnooze={handleSnooze} />
    </div>
  );
}
