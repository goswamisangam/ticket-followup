export type FollowUpStatus = "pending" | "done" | "missed";

export interface FollowUpEvent {
  id: string;
  sequence: number;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // "HH:mm", start of the reminder window
  status: FollowUpStatus;
  completedAt?: string; // ISO timestamp
  snoozeCount: number;
  nextPromptAt?: string; // ISO timestamp
  note?: string;
  googleEventId?: string;
}

export type TicketStatus = "active" | "confirmed" | "lost" | "cancelled";

export interface Ticket {
  id: string;
  ticketNumber: string;
  clientName?: string;
  location?: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  dateEntered: string; // YYYY-MM-DD
  status: TicketStatus;
  notes?: string;
  followUps: FollowUpEvent[];
  createdAt: string;
  updatedAt: string;
  googleCheckInEventId?: string;
}

export interface Settings {
  maxFollowUps: number;
  windowStart: string; // "HH:mm"
  windowEnd: string; // "HH:mm"
  snoozeMinutes: number;
  notifyBrowser: boolean;
}

export interface DbShape {
  tickets: Ticket[];
  settings: Settings;
}
