"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarCheck2, CalendarOff } from "lucide-react";
import { fetchGoogleStatus, type GoogleStatus } from "@/lib/api-client";

export function GoogleCalendarCard() {
  const [status, setStatus] = useState<GoogleStatus | null>(null);

  useEffect(() => {
    fetchGoogleStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  return (
    <Card className="max-w-2xl shadow-sm">
      <CardHeader>
        <CardTitle>Google Calendar</CardTitle>
        <CardDescription>
          Syncs check-ins and every follow-up to a Google Calendar via a service account, so you get
          reminders on your phone and Gmail too.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status === null ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : status.configured ? (
          <div className="flex items-center gap-2 text-sm">
            <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
            <span>
              Syncing to <code className="rounded bg-muted px-1">{status.calendarId}</code>
            </span>
          </div>
        ) : (
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <CalendarOff className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Not configured yet — add <code className="rounded bg-muted px-1">GOOGLE_SERVICE_ACCOUNT_EMAIL</code>,{" "}
              <code className="rounded bg-muted px-1">GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY</code>, and{" "}
              <code className="rounded bg-muted px-1">GOOGLE_CALENDAR_ID</code> to your environment (and share
              your calendar with the service account email), then restart the dev server.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
