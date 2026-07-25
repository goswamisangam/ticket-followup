import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { deleteTicketCalendarEvents, getValidAccessToken } from "@/lib/google-calendar";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const db = await readDb();
  const index = db.tickets.findIndex((t) => t.id === id);
  if (index === -1) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const allowed = ["status", "notes", "clientName", "location", "checkIn", "checkOut"] as const;
  const ticket = { ...db.tickets[index] };
  for (const key of allowed) {
    if (key in body) {
      // @ts-expect-error - narrow assignment across allowed keys
      ticket[key] = body[key];
    }
  }
  ticket.updatedAt = new Date().toISOString();
  db.tickets[index] = ticket;
  await writeDb(db);

  return NextResponse.json(ticket);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await readDb();
  const index = db.tickets.findIndex((t) => t.id === id);
  if (index === -1) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const [removed] = db.tickets.splice(index, 1);
  await writeDb(db);

  try {
    const accessToken = await getValidAccessToken();
    if (accessToken) {
      await deleteTicketCalendarEvents(accessToken, removed);
    }
  } catch (err) {
    console.error("Google Calendar cleanup failed for deleted ticket:", err);
  }

  return NextResponse.json({ ok: true });
}
