"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { createTicket, type NewTicketInput } from "@/lib/api-client";
import { toast } from "sonner";

export function TicketFormDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<NewTicketInput>({
    ticketNumber: "",
    clientName: "",
    location: "",
    checkIn: "",
    checkOut: "",
    notes: "",
  });

  function update<K extends keyof NewTicketInput>(key: K, value: NewTicketInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function reset() {
    setForm({ ticketNumber: "", clientName: "", location: "", checkIn: "", checkOut: "", notes: "" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.ticketNumber || !form.checkIn || !form.checkOut) {
      toast.error("Ticket number, check-in, and check-out are required");
      return;
    }
    if (form.checkOut < form.checkIn) {
      toast.error("Check-out must be on or after check-in");
      return;
    }
    setSubmitting(true);
    try {
      const ticket = await createTicket(form);
      toast.success(`${ticket.ticketNumber} added`, {
        description: `${ticket.followUps.length} follow-up${ticket.followUps.length === 1 ? "" : "s"} scheduled before check-in`,
      });
      reset();
      setOpen(false);
      onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add ticket");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="gap-2" />}>
        <Plus className="h-4 w-4" />
        New ticket
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a ticket</DialogTitle>
          <DialogDescription>
            Follow-ups are scheduled automatically starting today, one per day, always finishing before check-in.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ticketNumber">Ticket number</Label>
            <Input
              id="ticketNumber"
              placeholder="TRE-113224"
              value={form.ticketNumber}
              onChange={(e) => update("ticketNumber", e.target.value)}
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="clientName">Client (optional)</Label>
              <Input
                id="clientName"
                value={form.clientName}
                onChange={(e) => update("clientName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location (optional)</Label>
              <Input
                id="location"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="checkIn">Check-in</Label>
              <Input
                id="checkIn"
                type="date"
                value={form.checkIn}
                onChange={(e) => update("checkIn", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checkOut">Check-out</Label>
              <Input
                id="checkOut"
                type="date"
                value={form.checkOut}
                onChange={(e) => update("checkOut", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              rows={2}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Adding..." : "Add ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
