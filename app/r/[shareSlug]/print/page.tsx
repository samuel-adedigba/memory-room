"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { QRCodeCard } from "@/components/QRCodeCard";

export default function PrintPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const [title, setTitle] = useState<string>("Our Memory Room");
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/r/${shareSlug}` : "";

  useEffect(() => {
    fetch(`/api/rooms/${shareSlug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.room?.title && setTitle(d.room.title))
      .catch(() => {});
  }, [shareSlug]);

  return (
    <main className="min-h-screen bg-white px-4 py-10">
      <div className="no-print mx-auto mb-6 max-w-md text-center">
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print this card
        </Button>
      </div>

      <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-neutral-200 p-10 text-center">
        <h1 className="font-display text-2xl text-neutral-900">{title}</h1>
        <div className="mt-6">
          <QRCodeCard url={shareUrl} filename={`${shareSlug}-print`} />
        </div>
        <p className="mt-6 text-sm text-neutral-600">Scan this to open our little memory room.</p>
      </div>
    </main>
  );
}
