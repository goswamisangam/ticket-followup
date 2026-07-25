"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSettings, fetchTickets } from "@/lib/api-client";
import type { Settings, Ticket } from "@/lib/types";

export function useDashboardData() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [t, s] = await Promise.all([fetchTickets(), fetchSettings()]);
    setTickets(t);
    // Avoid replacing the settings object reference when nothing actually
    // changed, so the settings form (which resyncs on reference change)
    // doesn't get clobbered mid-edit by the background poll.
    setSettings((prev) => (prev && JSON.stringify(prev) === JSON.stringify(s) ? prev : s));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 20_000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { tickets, settings, loading, refresh, setTickets, setSettings };
}
