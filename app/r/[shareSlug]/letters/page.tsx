"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Mail, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LetterEnvelopeCard } from "@/components/LetterEnvelopeCard";
import { WriteLetterDialog } from "@/components/WriteLetterDialog";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";

type LetterListItem = {
  publicId: string;
  title: string;
  recipientName: string;
  authorName: string;
  style: string;
  createdAt: string;
};

export default function LettersPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const [letters, setLetters] = useState<LetterListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const [writeOpen, setWriteOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErrored(false);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}/letters`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLetters(data.items);
    } catch {
      setErrored(true);
    } finally {
      setLoading(false);
    }
  }, [shareSlug]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-lavender-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Link href={`/r/${shareSlug}`} className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
            <ArrowLeft className="h-4 w-4" /> Room
          </Link>
          <Button size="sm" onClick={() => setWriteOpen(true)}>
            <Plus className="h-4 w-4" /> Write a Letter
          </Button>
        </div>

        <h1 className="mt-5 font-display text-2xl text-neutral-900 sm:text-3xl">Letters</h1>

        <div className="mt-6 space-y-3">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-neutral-100" />
            ))}

          {!loading && errored && <ErrorState onRetry={load} body="We couldn't load the letters. Please try again." />}

          {!loading && !errored && letters.length === 0 && (
            <EmptyState
              icon={Mail}
              title="No letters yet."
              body="Write something they will want to read again."
              action={<Button onClick={() => setWriteOpen(true)}>Write a Letter</Button>}
            />
          )}

          {!loading &&
            !errored &&
            letters.map((letter) => <LetterEnvelopeCard key={letter.publicId} shareSlug={shareSlug} letter={letter} />)}
        </div>
      </div>

      <WriteLetterDialog shareSlug={shareSlug} open={writeOpen} onClose={() => setWriteOpen(false)} onCreated={load} />
    </main>
  );
}
