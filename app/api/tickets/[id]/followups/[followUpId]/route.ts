import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getValidAccessToken, updateCalendarEvent } from "@/lib/google-calendar";

type Action = "done" | "snooze" | "reopen" | "reschedule";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; followUpId: string }> }
) {
  const { id, followUpId } = await params;
  const body = (await request.json()) as { action: Action; note?: string; scheduledTime?: string };

  const db = await readDb();
  const ticketIndex = db.tickets.findIndex((t) => t.id === id);
  if (ticketIndex === -1) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const ticket = { ...db.tickets[ticketIndex] };
  const fIndex = ticket.followUps.findIndex((f) => f.id === followUpId);
  if (fIndex === -1) {
    return NextResponse.json({ error: "Follow-up not found" }, { status: 404 });
  }

  const followUps = [...ticket.followUps];
  const followUp = { ...followUps[fIndex] };
  const now = new Date();

  if (body.action === "done") {
    followUp.status = "done";
    followUp.completedAt = now.toISOString();
    followUp.nextPromptAt = undefined;
  } else if (body.action === "snooze") {
    followUp.snoozeCount += 1;
    followUp.nextPromptAt = new Date(
      now.getTime() + db.settings.snoozeMinutes * 60_000
    ).toISOString();
  } else if (body.action === "reopen") {
    followUp.status = "pending";
    followUp.completedAt = undefined;
  } else if (body.action === "reschedule" && body.scheduledTime) {
    followUp.scheduledTime = body.scheduledTime;
  }

  if (body.note !== undefined) {
    followUp.note = body.note;
  }

  followUps[fIndex] = followUp;
  ticket.followUps = followUps;
  ticket.updatedAt = now.toISOString();
  db.tickets[ticketIndex] = ticket;
  await writeDb(db);

  if (followUp.googleEventId) {
    try {
      const accessToken = await getValidAccessToken();
      if (accessToken) {
        if (body.action === "done") {
          await updateCalendarEvent(accessToken, followUp.googleEventId, {
            summary: `✅ Follow up: ${ticket.ticketNumber} (#${followUp.sequence})`,
          });
        } else if (body.action === "snooze" && followUp.nextPromptAt) {
          const start = new Date(followUp.nextPromptAt);
          const end = new Date(start.getTime() + 30 * 60_000);
          await updateCalendarEvent(accessToken, followUp.googleEventId, {
            start: { dateTime: start.toISOString() },
            end: { dateTime: end.toISOString() },
          });
        } else if (body.action === "reschedule") {
          const [h, m] = followUp.scheduledTime.split(":").map(Number);
          const start = new Date(`${followUp.scheduledDate}T00:00:00.000Z`);
          start.setUTCHours(h, m, 0, 0);
          const end = new Date(start.getTime() + 30 * 60_000);
          await updateCalendarEvent(accessToken, followUp.googleEventId, {
            start: { dateTime: start.toISOString() },
            end: { dateTime: end.toISOString() },
          });
        }
      }
    } catch (err) {
      console.error("Google Calendar sync failed for follow-up update:", err);
    }
  }

  return NextResponse.json(ticket);
}
