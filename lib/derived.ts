import { isFollowUpDueNow } from "./scheduling";
import type { FollowUpEvent, FollowUpStatus, Ticket } from "./types";

export interface QueueItem {
  ticket: Ticket;
  followUp: FollowUpEvent;
}

export function getTodaysQueue(tickets: Ticket[], now: Date): QueueItem[] {
  const today = now.toISOString().slice(0, 10);
  const items: QueueItem[] = [];
  for (const ticket of tickets) {
    if (ticket.status !== "active") continue;
    for (const followUp of ticket.followUps) {
      if (followUp.status === "pending" && followUp.scheduledDate === today) {
        items.push({ ticket, followUp });
      }
    }
  }
  return items.sort((a, b) => a.followUp.sequence - b.followUp.sequence);
}

export function getDueNowQueue(tickets: Ticket[], now: Date): QueueItem[] {
  return getTodaysQueue(tickets, now).filter((item) =>
    isFollowUpDueNow(item.followUp, now)
  );
}

export interface DashboardStats {
  activeTickets: number;
  dueToday: number;
  missedTotal: number;
  confirmed: number;
  lost: number;
  conversionRate: number;
}

export function computeStats(tickets: Ticket[], now: Date): DashboardStats {
  const activeTickets = tickets.filter((t) => t.status === "active").length;
  const dueToday = getTodaysQueue(tickets, now).length;
  const missedTotal = tickets.reduce(
    (sum, t) => sum + t.followUps.filter((f) => f.status === "missed").length,
    0
  );
  const confirmed = tickets.filter((t) => t.status === "confirmed").length;
  const lost = tickets.filter((t) => t.status === "lost").length;
  const resolved = confirmed + lost;
  const conversionRate = resolved > 0 ? Math.round((confirmed / resolved) * 100) : 0;
  return { activeTickets, dueToday, missedTotal, confirmed, lost, conversionRate };
}

export interface HistoryRow {
  ticketId: string;
  ticketNumber: string;
  clientName?: string;
  location?: string;
  sequence: number;
  scheduledDate: string;
  status: FollowUpStatus;
  completedAt?: string;
  snoozeCount: number;
}

export function flattenHistory(tickets: Ticket[]): HistoryRow[] {
  const rows: HistoryRow[] = [];
  for (const t of tickets) {
    for (const f of t.followUps) {
      rows.push({
        ticketId: t.id,
        ticketNumber: t.ticketNumber,
        clientName: t.clientName,
        location: t.location,
        sequence: f.sequence,
        scheduledDate: f.scheduledDate,
        status: f.status,
        completedAt: f.completedAt,
        snoozeCount: f.snoozeCount,
      });
    }
  }
  return rows.sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
}

export interface DailyAgg {
  date: string;
  done: number;
  missed: number;
  pending: number;
}

export function aggregateByDay(rows: HistoryRow[]): DailyAgg[] {
  const map = new Map<string, DailyAgg>();
  for (const r of rows) {
    const entry = map.get(r.scheduledDate) ?? {
      date: r.scheduledDate,
      done: 0,
      missed: 0,
      pending: 0,
    };
    entry[r.status] += 1;
    map.set(r.scheduledDate, entry);
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}
