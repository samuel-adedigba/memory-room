"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RoomCodeInput } from "@/components/RoomCodeInput";

/**
 * Shown when someone opens a room's share link (e.g. from a scanned QR
 * code) but doesn't have a valid access cookie yet. They must actively
 * enter the code and click "Open Memory Room" — the app never grants
 * access purely from the URL, even if the slug is already known.
 */
export function RoomAccessGate({ shareSlug, roomTitleHint }: { shareSlug: string; roomTitleHint?: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/rooms/enter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: code, shareSlug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "That code didn't work.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network hiccup — please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-blush-50 via-white to-lavender-50 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white/80 p-8 text-center shadow-soft">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blush-400 text-white">
          <Heart className="h-5 w-5" fill="currentColor" strokeWidth={0} />
        </div>
        <h1 className="font-display text-2xl text-neutral-900">
          {roomTitleHint ? `Open "${roomTitleHint}"` : "Someone shared a memory room with you"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">Enter the room code to step inside.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-3 text-left">
          <RoomCodeInput value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={loading || !code}>
            {loading ? "Opening…" : "Open Memory Room"}
          </Button>
        </form>
      </div>
    </main>
  );
}
