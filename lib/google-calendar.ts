import { createSign } from "crypto";
import { addDays, format, parseISO } from "date-fns";
import type { Ticket } from "./types";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";

function getServiceAccountEmail(): string | undefined {
  return process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
}

function getPrivateKey(): string | undefined {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  // .env files can't hold real newlines in a single-line value, so the key is
  // stored with literal "\n" escapes and unescaped here before use.
  return raw?.replace(/\\n/g, "\n");
}

function getCalendarId(): string | undefined {
  return process.env.GOOGLE_CALENDAR_ID;
}

export function isGoogleConfigured(): boolean {
  return Boolean(getServiceAccountEmail() && getPrivateKey() && getCalendarId());
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function signJwt(email: string, privateKey: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;
  const signature = createSign("RSA-SHA256").update(signingInput).sign(privateKey);
  return `${signingInput}.${base64url(signature)}`;
}

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

/** Returns a valid access token for the configured service account, or null if not configured. */
export async function getValidAccessToken(): Promise<string | null> {
  if (!isGoogleConfigured()) return null;

  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.accessToken;
  }

  const jwt = signJwt(getServiceAccountEmail()!, getPrivateKey()!);
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    console.error("Google service account token request failed:", await res.text());
    return null;
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return cachedToken.accessToken;
}

interface CalendarEventPayload {
  summary: string;
  description?: string;
  start: { date: string } | { dateTime: string };
  end: { date: string } | { dateTime: string };
  reminders?: {
    useDefault: boolean;
    overrides?: { method: "popup" | "email"; minutes: number }[];
  };
}

function eventsUrl(path: string): string {
  const calendarId = encodeURIComponent(getCalendarId()!);
  return `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events${path}`;
}

async function callCalendarApi(accessToken: string, path: string, init: RequestInit): Promise<Response> {
  return fetch(eventsUrl(path), {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}`, ...init.headers },
  });
}

export async function createCalendarEvent(
  accessToken: string,
  payload: CalendarEventPayload
): Promise<string | null> {
  const res = await callCalendarApi(accessToken, "", { method: "POST", body: JSON.stringify(payload) });
  if (!res.ok) {
    console.error("Google Calendar create event failed:", await res.text());
    return null;
  }
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function updateCalendarEvent(
  accessToken: string,
  eventId: string,
  payload: Partial<CalendarEventPayload>
): Promise<void> {
  const res = await callCalendarApi(accessToken, `/${eventId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    console.error("Google Calendar update event failed:", await res.text());
  }
}

export async function deleteCalendarEvent(accessToken: string, eventId: string): Promise<void> {
  const res = await callCalendarApi(accessToken, `/${eventId}`, { method: "DELETE" });
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    console.error("Google Calendar delete event failed:", await res.text());
  }
}

function followUpDateTime(scheduledDate: string, scheduledTime: string): Date {
  const [h, m] = scheduledTime.split(":").map(Number);
  const d = parseISO(scheduledDate);
  d.setHours(h, m, 0, 0);
  return d;
}

/** Creates the check-in all-day event plus one timed event per follow-up, returning the ticket with event IDs attached. */
export async function syncTicketToCalendar(accessToken: string, ticket: Ticket): Promise<Ticket> {
  const checkInEventId = await createCalendarEvent(accessToken, {
    summary: `Check-in: ${ticket.ticketNumber}${ticket.clientName ? ` (${ticket.clientName})` : ""}`,
    description: [ticket.location, ticket.notes].filter(Boolean).join(" · ") || undefined,
    start: { date: ticket.checkIn },
    end: { date: format(addDays(parseISO(ticket.checkIn), 1), "yyyy-MM-dd") },
    reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 0 }] },
  });

  const followUps = [];
  for (const followUp of ticket.followUps) {
    const start = followUpDateTime(followUp.scheduledDate, followUp.scheduledTime);
    const end = new Date(start.getTime() + 30 * 60_000);
    const googleEventId = await createCalendarEvent(accessToken, {
      summary: `Follow up: ${ticket.ticketNumber} (#${followUp.sequence})`,
      description: [ticket.clientName, ticket.location].filter(Boolean).join(" · ") || undefined,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 0 }] },
    });
    followUps.push(googleEventId ? { ...followUp, googleEventId } : followUp);
  }

  return {
    ...ticket,
    googleCheckInEventId: checkInEventId ?? undefined,
    followUps,
  };
}

export async function deleteTicketCalendarEvents(accessToken: string, ticket: Ticket): Promise<void> {
  if (ticket.googleCheckInEventId) {
    await deleteCalendarEvent(accessToken, ticket.googleCheckInEventId);
  }
  for (const followUp of ticket.followUps) {
    if (followUp.googleEventId) {
      await deleteCalendarEvent(accessToken, followUp.googleEventId);
    }
  }
}
