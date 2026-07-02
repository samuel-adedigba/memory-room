"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Copy, Printer, ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { QRCodeCard } from "@/components/QRCodeCard";
import { toast } from "sonner";

type JustCreated = { roomCode: string; shareUrl: string; title: string };

export default function SharePage() {
  const params = useParams<{ shareSlug: string }>();
  const searchParams = useSearchParams();
  const shareSlug = params.shareSlug;
  const created = searchParams.get("created") === "1";

  const [justCreated, setJustCreated] = useState<JustCreated | null>(null);
  const shareUrl =
    justCreated?.shareUrl ?? `${typeof window !== "undefined" ? window.location.origin : ""}/r/${shareSlug}`;

  useEffect(() => {
    if (!created) return;
    const raw = sessionStorage.getItem(`memory-room:just-created:${shareSlug}`);
    if (raw) {
      setJustCreated(JSON.parse(raw));
      sessionStorage.removeItem(`memory-room:just-created:${shareSlug}`);
    }
  }, [created, shareSlug]);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Your browser blocked clipboard access. Copy it manually instead.");
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-gold-50 via-white to-white px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link
          href={`/r/${shareSlug}`}
          className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to room
        </Link>

        <div className="mt-6 rounded-3xl bg-white/80 p-7 text-center shadow-soft sm:p-9">
          {justCreated ? (
            <>
              <h1 className="font-display text-2xl text-neutral-900">Your room is ready 🎉</h1>
              <p className="mt-1 text-sm text-neutral-500">&ldquo;{justCreated.title}&rdquo;</p>
            </>
          ) : (
            <h1 className="font-display text-2xl text-neutral-900">Share this room</h1>
          )}

          <div className="mt-6">
            <QRCodeCard url={shareUrl} filename={shareSlug} />
          </div>

          {justCreated && (
            <div className="mt-6 rounded-2xl border border-gold-100 bg-gold-50/60 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-gold-600">Room code</div>
              <div className="mt-1 font-mono text-xl tracking-wider text-neutral-900">{justCreated.roomCode}</div>
              <p className="mt-2 text-xs text-neutral-500">
                This is the only time we&apos;ll show your full code — save it somewhere safe before sharing it.
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => copy(justCreated.roomCode, "Room code")}
              >
                <Copy className="h-4 w-4" /> Copy room code
              </Button>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" className="flex-1" onClick={() => copy(shareUrl, "Room link")}>
              <Copy className="h-4 w-4" /> Copy link
            </Button>
            <Link href={`/r/${shareSlug}/print`} className="flex-1">
              <Button variant="secondary" className="w-full">
                <Printer className="h-4 w-4" /> Printable card
              </Button>
            </Link>
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-neutral-50 p-3 text-left text-xs text-neutral-500">
            <ShieldAlert className="h-4 w-4 shrink-0 text-neutral-400" />
            Anyone with this code can view and add memories to this room. It isn&apos;t end-to-end encrypted — treat
            it like a private link you&apos;d only send to people you trust.
          </div>

          <div className="mt-6">
            <Link href={`/r/${shareSlug}`}>
              <Button size="lg" className="w-full">
                Open Room
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
