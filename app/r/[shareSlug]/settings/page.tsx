"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, RefreshCcw, Archive, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { ThemePicker } from "@/components/ThemePicker";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { ErrorState } from "@/components/ErrorState";
import { ThemeId } from "@/lib/themes";
import { formatBytes } from "@/lib/utils";
import { toast } from "sonner";

type RoomSettings = {
  title: string;
  description?: string;
  theme: ThemeId;
  isOwner: boolean;
  memoryCount: number;
  letterCount: number;
  roomCodeDisplayHint?: string;
};

export default function SettingsPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const router = useRouter();

  const [room, setRoom] = useState<RoomSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [rotateConfirmOpen, setRotateConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}`);
      const data = await res.json();
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (!res.ok) throw new Error();
      if (!data.room.isOwner) {
        setForbidden(true);
        return;
      }
      setRoom(data.room);
    } catch {
      setForbidden(true);
    } finally {
      setLoading(false);
    }
  }, [shareSlug]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!room) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: room.title, description: room.description, theme: room.theme }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Couldn't save changes.");
        return;
      }
      toast.success("Room updated.");
    } finally {
      setSaving(false);
    }
  }

  async function rotateCode() {
    setRotating(true);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}/rotate-code`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Couldn't rotate the code.");
        return;
      }
      setNewCode(data.roomCode);
      toast.success("Room code rotated. Share the new code with your people.");
    } finally {
      setRotating(false);
      setRotateConfirmOpen(false);
    }
  }

  async function archiveRoom() {
    setArchiving(true);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}/archive`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Couldn't archive the room.");
        return;
      }
      toast.success("Room archived.");
      router.push("/");
    } finally {
      setArchiving(false);
      setArchiveConfirmOpen(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="h-64 w-full max-w-md animate-pulse rounded-2xl bg-neutral-100" />
      </main>
    );
  }

  if (forbidden || !room) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <ErrorState
          title="Owner access needed"
          body="Only the person who created this room can view its settings."
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-neutral-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-xl">
        <Link href={`/r/${shareSlug}`} className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
          <ArrowLeft className="h-4 w-4" /> Room
        </Link>

        <h1 className="mt-5 font-display text-2xl text-neutral-900 sm:text-3xl">Room settings</h1>

        <div className="mt-6 space-y-6 rounded-3xl bg-white/80 p-6 shadow-soft sm:p-8">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700">Room title</label>
            <Input value={room.title} onChange={(e) => setRoom({ ...room, title: e.target.value })} maxLength={80} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700">Description</label>
            <TextArea
              rows={3}
              value={room.description || ""}
              onChange={(e) => setRoom({ ...room, description: e.target.value })}
              maxLength={300}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700">Theme</label>
            <ThemePicker value={room.theme} onChange={(id) => setRoom({ ...room, theme: id })} />
          </div>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>

        <div className="mt-6 space-y-4 rounded-3xl bg-white/80 p-6 shadow-soft sm:p-8">
          <h2 className="font-display text-lg text-neutral-900">Room code</h2>
          {room.roomCodeDisplayHint && (
            <p className="font-mono text-sm text-neutral-500">{room.roomCodeDisplayHint}</p>
          )}
          <p className="text-xs text-neutral-500">
            Rotating creates a brand-new code and immediately disables the old one. Anyone still using the old code
            will lose access until you share the new one.
          </p>
          {newCode && (
            <div className="flex items-center justify-between rounded-xl bg-gold-50 px-4 py-3">
              <span className="font-mono text-lg tracking-wider text-neutral-900">{newCode}</span>
              <button
                aria-label="Copy new code"
                onClick={() => {
                  navigator.clipboard.writeText(newCode).then(() => toast.success("Copied"));
                }}
                className="rounded-lg p-2 text-neutral-500 hover:bg-white focus-ring"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          )}
          <Button variant="secondary" onClick={() => setRotateConfirmOpen(true)} disabled={rotating}>
            <RefreshCcw className="h-4 w-4" /> Rotate room code
          </Button>
        </div>

        <div className="mt-6 space-y-4 rounded-3xl bg-white/80 p-6 shadow-soft sm:p-8">
          <h2 className="font-display text-lg text-neutral-900">Storage & activity</h2>
          <p className="text-sm text-neutral-500">
            {room.memoryCount} memories · {room.letterCount} letters
          </p>
        </div>

        <div className="mt-6 rounded-3xl border border-red-100 bg-red-50/50 p-6 shadow-soft sm:p-8">
          <h2 className="font-display text-lg text-red-700">Archive this room</h2>
          <p className="mt-1 text-sm text-red-600/80">
            Archived rooms are no longer accessible to anyone, including you, via their code or link.
          </p>
          <Button variant="danger" className="mt-4" onClick={() => setArchiveConfirmOpen(true)}>
            <Archive className="h-4 w-4" /> Archive room
          </Button>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={rotateConfirmOpen}
        title="Rotate the room code?"
        body="The current code will stop working immediately. Make sure you're ready to share the new one."
        onCancel={() => setRotateConfirmOpen(false)}
        onConfirm={rotateCode}
        loading={rotating}
      />
      <ConfirmDeleteDialog
        open={archiveConfirmOpen}
        title="Archive this room?"
        body="This locks the room for everyone, including you. This can't be undone from the app."
        onCancel={() => setArchiveConfirmOpen(false)}
        onConfirm={archiveRoom}
        loading={archiving}
      />
    </main>
  );
}
