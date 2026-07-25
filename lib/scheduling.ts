import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { FollowUpEvent, Settings, Ticket } from "./types";

function newId(): string {
  return crypto.randomUUID();
}

/**
 * Follow-up #1 lands the same day the ticket is entered. Each further
 * follow-up is one calendar day later, capped at settings.maxFollowUps,
 * and always capped so the last one falls before the check-in date.
 */
export function buildFollowUps(
  dateEntered: string,
  checkIn: string,
  settings: Settings
): FollowUpEvent[] {
  const entered = parseISO(dateEntered);
  const checkInDate = parseISO(checkIn);
  const availableDays = Math.max(1, differenceInCalendarDays(checkInDate, entered));
  const count = Math.min(settings.maxFollowUps, availableDays);

  return Array.from({ length: count }, (_, i) => {
    const date = addDays(entered, i);
    return {
      id: newId(),
      sequence: i + 1,
      scheduledDate: format(date, "yyyy-MM-dd"),
      scheduledTime: settings.windowStart,
      status: "pending",
      snoozeCount: 0,
    } satisfies FollowUpEvent;
  });
}

/** True when a pending follow-up should be actively alarming right now. */
export function isFollowUpDueNow(followUp: FollowUpEvent, now: Date): boolean {
  if (followUp.status !== "pending") return false;
  const today = format(now, "yyyy-MM-dd");
  if (followUp.scheduledDate !== today) return false;

  if (followUp.nextPromptAt) {
    return now >= new Date(followUp.nextPromptAt);
  }

  const [h, m] = followUp.scheduledTime.split(":").map(Number);
  const windowStart = new Date(now);
  windowStart.setHours(h, m, 0, 0);
  return now >= windowStart;
}

/** Marks any pending follow-up whose scheduled day has already passed as missed. */
export function withMissedFollowUpsMarked(ticket: Ticket, now: Date): Ticket {
  const today = format(now, "yyyy-MM-dd");
  let changed = false;
  const followUps = ticket.followUps.map((f) => {
    if (f.status === "pending" && f.scheduledDate < today) {
      changed = true;
      return { ...f, status: "missed" as const };
    }
    return f;
  });
  if (!changed) return ticket;
  return { ...ticket, followUps, updatedAt: new Date().toISOString() };
}
