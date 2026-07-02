"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Mail, Printer, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ErrorState";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { getOrCreateContributorToken } from "@/lib/utils";
import { toast } from "sonner";

const STYLE_CLASSES: Record<string, string> = {
  "classic-handwritten": "bg-[#fdfaf3] border-amber-200",
  "soft-pink-note": "bg-blush-50 border-blush-200",
  "lavender-stationery": "bg-lavender-50 border-lavender-200",
  "golden-postcard": "bg-gold-50 border-gold-200",
  "minimal-typewriter": "bg-neutral-50 border-neutral-300 font-mono",
};

type LetterDetail = {
  publicId: string;
  title: string;
  recipientName: string;
  authorName: string;
  body: string;
  style: string;
  letterDate?: string;
  createdAt: string;
};

export default function LetterReaderPage() {
  const { shareSlug, letterPublicId } = useParams<{ shareSlug: string; letterPublicId: string }>();
  const router = useRouter();
  const [letter, setLetter] = useState<LetterDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const [opened, setOpened] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErrored(false);
    try {
      const res = await fetch(`/api/letters/${letterPublicId}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLetter(data.letter);
    } catch {
      setErrored(true);
    } finally {
      setLoading(false);
    }
  }, [letterPublicId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/letters/${letterPublicId}`, {
        method: "DELETE",
        headers: { "x-contributor-token": getOrCreateContributorToken() },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Couldn't delete this letter.");
        setDeleting(false);
        return;
      }
      toast.success("Letter deleted.");
      router.push(`/r/${shareSlug}/letters`);
    } catch {
      toast.error("Network hiccup — please try again.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="h-64 w-full max-w-md animate-pulse rounded-2xl bg-neutral-100" />
      </main>
    );
  }

  if (errored || !letter) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <ErrorState title="Letter not found" body="This letter may have been removed." onRetry={load} />
      </main>
    );
  }

  const styleClass = STYLE_CLASSES[letter.style] || STYLE_CLASSES["classic-handwritten"];

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-neutral-50 px-4 py-10">
      <div className="no-print mx-auto mb-6 flex max-w-lg items-center justify-between">
        <Link href={`/r/${shareSlug}/letters`} className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
          <ArrowLeft className="h-4 w-4" /> Letters
        </Link>
        {opened && (
          <div className="flex items-center gap-1">
            <button aria-label="Print" onClick={() => window.print()} className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 focus-ring">
              <Printer className="h-4 w-4" />
            </button>
            <button
              aria-label="Delete letter"
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-500 focus-ring"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-lg">
        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.button
              key="envelope"
              type="button"
              onClick={() => setOpened(true)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05, y: -10 }}
              transition={{ duration: 0.4 }}
              className={`flex w-full flex-col items-center gap-4 rounded-2xl border-2 p-14 shadow-soft focus-ring ${styleClass}`}
            >
              <Mail className="h-10 w-10 text-neutral-500" />
              <div className="text-center">
                <div className="font-display text-lg text-neutral-800">{letter.title}</div>
                <div className="mt-1 text-sm text-neutral-500">For {letter.recipientName}</div>
              </div>
              <span className="text-xs text-neutral-400">Tap to open</span>
            </motion.button>
          ) : (
            <motion.div
              key="letter"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={`rounded-2xl border-2 p-8 shadow-soft sm:p-10 ${styleClass}`}
            >
              <div className="text-center">
                <h1 className="font-display text-2xl text-neutral-900">{letter.title}</h1>
                <p className="mt-1 text-sm text-neutral-500">
                  For {letter.recipientName} · from {letter.authorName}
                </p>
                <p className="mt-0.5 text-xs text-neutral-400">
                  {format(new Date(letter.letterDate || letter.createdAt), "MMMM d, yyyy")}
                </p>
              </div>
              <div className="mt-6 whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-800">
                {letter.body}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ConfirmDeleteDialog
        open={confirmOpen}
        title="Delete this letter?"
        body="This can't be undone."
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </main>
  );
}
