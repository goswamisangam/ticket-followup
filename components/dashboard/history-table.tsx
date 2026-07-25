"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Ticket } from "@/lib/types";
import { flattenHistory } from "@/lib/derived";
import { FollowUpStatusBadge } from "./status-badge";

export function HistoryTable({ tickets }: { tickets: Ticket[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const rows = useMemo(() => flattenHistory(tickets), [tickets]);

  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (query && !r.ticketNumber.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">Follow-up history</CardTitle>
        <div className="flex gap-2">
          <Input
            placeholder="Search ticket number..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 w-48"
          />
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value ?? "all")}>
            <SelectTrigger className="h-8 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="done">Done</SelectItem>
              <SelectItem value="missed">Missed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-y-auto rounded-lg border">
          <Table>
            <TableHeader className="sticky top-0 bg-background">
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Client / Location</TableHead>
                <TableHead>Follow-up</TableHead>
                <TableHead>Scheduled date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Completed at</TableHead>
                <TableHead>Snoozes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                    No history matches these filters.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((row, i) => (
                <TableRow key={`${row.ticketId}-${row.sequence}-${i}`}>
                  <TableCell className="font-medium">{row.ticketNumber}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {[row.clientName, row.location].filter(Boolean).join(" · ") || "—"}
                  </TableCell>
                  <TableCell>#{row.sequence}</TableCell>
                  <TableCell>{format(parseISO(row.scheduledDate), "MMM d, yyyy")}</TableCell>
                  <TableCell>
                    <FollowUpStatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {row.completedAt ? format(parseISO(row.completedAt), "MMM d, h:mm a") : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{row.snoozeCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
