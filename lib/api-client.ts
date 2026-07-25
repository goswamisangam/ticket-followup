import type { Settings, Ticket } from "./types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request to ${url} failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export function fetchTickets(): Promise<Ticket[]> {
  return request<Ticket[]>("/api/tickets");
}

export interface NewTicketInput {
  ticketNumber: string;
  clientName?: string;
  location?: string;
  checkIn: string;
  checkOut: string;
  notes?: string;
}

export function createTicket(input: NewTicketInput): Promise<Ticket> {
  return request<Ticket>("/api/tickets", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateTicket(id: string, patch: Partial<Ticket>): Promise<Ticket> {
  return request<Ticket>(`/api/tickets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteTicket(id: string): Promise<{ ok: true }> {
  return request<{ ok: true }>(`/api/tickets/${id}`, { method: "DELETE" });
}

export type FollowUpAction = "done" | "snooze" | "reopen";

export function updateFollowUp(
  ticketId: string,
  followUpId: string,
  action: FollowUpAction,
  note?: string
): Promise<Ticket> {
  return request<Ticket>(`/api/tickets/${ticketId}/followups/${followUpId}`, {
    method: "PATCH",
    body: JSON.stringify({ action, note }),
  });
}

export function fetchSettings(): Promise<Settings> {
  return request<Settings>("/api/settings");
}

export function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  return request<Settings>("/api/settings", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export interface GoogleStatus {
  configured: boolean;
  calendarId?: string;
}

export function fetchGoogleStatus(): Promise<GoogleStatus> {
  return request<GoogleStatus>("/api/auth/google/status");
}
