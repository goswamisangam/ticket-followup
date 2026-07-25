import { CalendarDays, History, LayoutDashboard, Settings, Ticket } from "lucide-react";

export type DashboardTab = "overview" | "tickets" | "calendar" | "history" | "settings";

export const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "tickets", label: "Tickets", icon: Ticket },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "history", label: "History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];
