import { NextResponse } from "next/server";
import { isGoogleConfigured } from "@/lib/google-calendar";

export async function GET() {
  return NextResponse.json({
    configured: isGoogleConfigured(),
    calendarId: isGoogleConfigured() ? process.env.GOOGLE_CALENDAR_ID : undefined,
  });
}
