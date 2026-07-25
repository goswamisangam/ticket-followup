"use client";

import { Fragment, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ChevronDown, ChevronRight, MoreHorizontal, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Ticket, TicketStatus } from "@/lib/types";
import { TicketStatusBadge, FollowUpStatusBadge } from "./status-badge";
import { deleteTicket, updateTicket } from "@/lib/api-client";
import { toast } from "sonner";

const STATUS_OPTIONS: TicketStatus[] = ["active", "confirmed", "lost", "cancelled"];

export function TicketsTable({
  tickets,
  onChanged,
}: {
  tickets: Ticket[];
  onChanged: () => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<Ticket | null>(null);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleStatusChange(ticket: Ticket, status: TicketStatus) {
    try {
      await updateTicket(ticket.id, { status });
      toast.success(`${ticket.ticketNumber} marked ${status}`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update ticket");
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteTicket(pendingDelete.id);
      toast.success(`${pendingDelete.ticketNumber} removed`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove ticket");
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Ticket</TableHead>
              <TableHead>Client / Location</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Follow-ups</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                  No tickets yet. Add one to get started.
                </TableCell>
              </TableRow>
            )}
            {tickets.map((ticket) => {
              const isOpen = expanded.has(ticket.id);
              const done = ticket.followUps.filter((f) => f.status === "done").length;
              return (
                <Fragment key={ticket.id}>
                  <TableRow className="cursor-pointer" onClick={() => toggle(ticket.id)}>
                    <TableCell>
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{ticket.ticketNumber}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {[ticket.clientName, ticket.location].filter(Boolean).join(" · ") || "—"}
                    </TableCell>
                    <TableCell>{format(parseISO(ticket.checkIn), "MMM d, yyyy")}</TableCell>
                    <TableCell>{format(parseISO(ticket.checkOut), "MMM d, yyyy")}</TableCell>
                    <TableCell className="text-sm">
                      {done}/{ticket.followUps.length} done
                    </TableCell>
                    <TableCell>
                      <TicketStatusBadge status={ticket.status} />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="h-8 w-8" />}>
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {STATUS_OPTIONS.filter((s) => s !== ticket.status).map((s) => (
                            <DropdownMenuItem key={s} onClick={() => handleStatusChange(ticket, s)}>
                              Mark {s}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setPendingDelete(ticket)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                  {isOpen && (
                    <TableRow>
                      <TableCell colSpan={8} className="bg-muted/40">
                        <div className="flex flex-wrap gap-2 py-2">
                          {ticket.followUps.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm"
                            >
                              <span className="text-muted-foreground">#{f.sequence}</span>
                              <span>{format(parseISO(f.scheduledDate), "MMM d")}</span>
                              <FollowUpStatusBadge status={f.status} />
                            </div>
                          ))}
                          {ticket.notes && (
                            <p className="w-full text-sm text-muted-foreground">Notes: {ticket.notes}</p>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {pendingDelete?.ticketNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the ticket and its follow-up history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
