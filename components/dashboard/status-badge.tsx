import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FollowUpStatus, TicketStatus } from "@/lib/types";

const ticketStyles: Record<TicketStatus, string> = {
  active: "bg-blue-50 text-blue-700 border-blue-200",
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  lost: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const ticketLabels: Record<TicketStatus, string> = {
  active: "Active",
  confirmed: "Confirmed",
  lost: "Lost",
  cancelled: "Cancelled",
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <Badge variant="outline" className={cn("font-medium", ticketStyles[status])}>
      {ticketLabels[status]}
    </Badge>
  );
}

const followUpStyles: Record<FollowUpStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  done: "bg-emerald-50 text-emerald-700 border-emerald-200",
  missed: "bg-red-50 text-red-700 border-red-200",
};

const followUpLabels: Record<FollowUpStatus, string> = {
  pending: "Pending",
  done: "Done",
  missed: "Missed",
};

export function FollowUpStatusBadge({ status }: { status: FollowUpStatus }) {
  return (
    <Badge variant="outline" className={cn("font-medium", followUpStyles[status])}>
      {followUpLabels[status]}
    </Badge>
  );
}
