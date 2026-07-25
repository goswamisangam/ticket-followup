import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { buildFollowUps, withMissedFollowUpsMarked } from "@/lib/scheduling";
import { getValidAccessToken, syncTicketToCalendar } from "@/lib/google-calendar";
import type { Ticket } from "@/lib/types";

export async function GET() {
  const db = await readDb();
  const now = new Date();
  let changed = false;
  const tickets = db.tickets.map((t) => {
    const updated = withMissedFollowUpsMarked(t, now);
    if (updated !== t) changed = true;
    return updated;
  });
  if (changed) {
    await writeDb({ ...db, tickets });
  }
  return NextResponse.json(tickets);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { ticketNumber, clientName, location, checkIn, checkOut, notes } = body;

  if (!ticketNumber || !checkIn || !checkOut) {
    return NextResponse.json(
      { error: "ticketNumber, checkIn, and checkOut are required" },
      { status: 400 }
    );
  }

  const db = await readDb();
  const now = new Date();
  const dateEntered = now.toISOString().slice(0, 10);

  let ticket: Ticket = {
    id: crypto.randomUUID(),
    ticketNumber: String(ticketNumber).trim(),
    clientName: clientName?.trim() || undefined,
    location: location?.trim() || undefined,
    checkIn,
    checkOut,
    dateEntered,
    status: "active",
    notes: notes?.trim() || undefined,
    followUps: buildFollowUps(dateEntered, checkIn, db.settings),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  try {
    const accessToken = await getValidAccessToken();
    if (accessToken) {
      ticket = await syncTicketToCalendar(accessToken, ticket);
    }
  } catch (err) {
    console.error("Google Calendar sync failed for new ticket:", err);
  }

  db.tickets.push(ticket);
  await writeDb(db);

  return NextResponse.json(ticket, { status: 201 });
}
