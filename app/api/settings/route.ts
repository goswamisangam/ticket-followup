import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json(db.settings);
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const db = await readDb();

  const settings = {
    ...db.settings,
    ...("maxFollowUps" in body ? { maxFollowUps: Number(body.maxFollowUps) } : {}),
    ...("windowStart" in body ? { windowStart: String(body.windowStart) } : {}),
    ...("windowEnd" in body ? { windowEnd: String(body.windowEnd) } : {}),
    ...("snoozeMinutes" in body ? { snoozeMinutes: Number(body.snoozeMinutes) } : {}),
    ...("notifyBrowser" in body ? { notifyBrowser: Boolean(body.notifyBrowser) } : {}),
  };

  await writeDb({ ...db, settings });
  return NextResponse.json(settings);
}
