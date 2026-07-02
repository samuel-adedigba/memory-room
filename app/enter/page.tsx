"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, DoorOpen } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { RoomCodeInput } from "@/components/RoomCodeInput";
import { toast } from "sonner";

function EnterRoomForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shareSlugHint = searchParams.get("slug") ?? "";

  const [code, setCode] = useState("");
  const [slug, setSlug] = useState(shareSlugHint);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!slug) {
      setError("Open this from your room's link or QR code, then enter the code here.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/rooms/enter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: code, shareSlug: slug }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setError(data.error ?? "Too many attempts. Please wait a bit and try again.");
        } else {
          setError(data.error ?? "That code didn't work.");
        }
        setLoading(false);
        return;
      }

      router.push(`/r/${data.room.shareSlug}`);
    } catch {
      setError("Network hiccup — please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-lavender-50 via-white to-white px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="mt-4 mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-lavender-400 text-white shadow-soft">
            <DoorOpen className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl text-neutral-900">Enter a room</h1>
          <p className="mt-2 text-sm text-neutral-500">
            {shareSlugHint
              ? "You're about to open a memory room. Enter its code to continue."
              : "Have a room code? Paste it below."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl bg-white/70 p-6 shadow-soft sm:p-8">
          {!shareSlugHint && (
            <div>
              <label htmlFor="slug" className="mb-1.5 block text-sm font-medium text-neutral-700">
                Room link or slug
              </label>
              <input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.trim())}
                placeholder="paste the room link here"
                className="w-full min-h-[44px] rounded-xl border border-neutral-200 px-4 py-2.5 text-sm focus-ring"
              />
              <p className="mt-1 text-xs text-neutral-400">
                Rooms are opened through their unique link — ask whoever shared it with you.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-neutral-700">
              Room code
            </label>
            <RoomCodeInput
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading || !code}>
            {loading ? "Opening room…" : "Open Memory Room"}
          </Button>
        </form>
      </div>
    </main>
  );
}

export default function EnterRoomPage() {
  return (
    <Suspense fallback={null}>
      <EnterRoomForm />
    </Suspense>
  );
}
