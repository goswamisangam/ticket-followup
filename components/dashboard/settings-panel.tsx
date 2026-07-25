"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { updateSettings } from "@/lib/api-client";
import type { Settings } from "@/lib/types";
import { toast } from "sonner";

export function SettingsPanel({
  settings,
  onSaved,
}: {
  settings: Settings;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(settings), [settings]);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSettings(form);
      toast.success("Settings saved");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function requestNotificationPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      toast.success("Browser notifications enabled");
    } else {
      toast.error("Browser notifications were not granted");
    }
  }

  return (
    <Card className="shadow-sm max-w-2xl">
      <CardHeader>
        <CardTitle>Follow-up rules</CardTitle>
        <CardDescription>
          Controls how new tickets get scheduled. Changing these only affects tickets added afterwards.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="maxFollowUps">Max follow-ups per ticket</Label>
            <Input
              id="maxFollowUps"
              type="number"
              min={1}
              max={10}
              value={form.maxFollowUps}
              onChange={(e) => setForm((f) => ({ ...f, maxFollowUps: Number(e.target.value) }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="snoozeMinutes">Snooze interval (minutes)</Label>
            <Input
              id="snoozeMinutes"
              type="number"
              min={1}
              max={240}
              value={form.snoozeMinutes}
              onChange={(e) => setForm((f) => ({ ...f, snoozeMinutes: Number(e.target.value) }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="windowStart">Daily reminder window start</Label>
            <Input
              id="windowStart"
              type="time"
              value={form.windowStart}
              onChange={(e) => setForm((f) => ({ ...f, windowStart: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="windowEnd">Daily reminder window end</Label>
            <Input
              id="windowEnd"
              type="time"
              value={form.windowEnd}
              onChange={(e) => setForm((f) => ({ ...f, windowEnd: e.target.value }))}
            />
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="notifyBrowser">Browser notifications</Label>
            <p className="text-sm text-muted-foreground">
              Pop a system notification when a follow-up becomes due, in addition to the in-app alarm.
            </p>
          </div>
          <Switch
            id="notifyBrowser"
            checked={form.notifyBrowser}
            onCheckedChange={(checked) => setForm((f) => ({ ...f, notifyBrowser: checked }))}
          />
        </div>
        {form.notifyBrowser && (
          <Button variant="outline" size="sm" onClick={requestNotificationPermission}>
            Grant notification permission
          </Button>
        )}

        <Separator />

        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save settings"}
        </Button>
      </CardContent>
    </Card>
  );
}
