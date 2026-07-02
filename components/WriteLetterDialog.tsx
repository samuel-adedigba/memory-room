"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { getOrCreateContributorToken } from "@/lib/utils";
import { toast } from "sonner";

const STYLES = [
  { value: "classic-handwritten", label: "Classic Handwritten" },
  { value: "soft-pink-note", label: "Soft Pink Note" },
  { value: "lavender-stationery", label: "Lavender Stationery" },
  { value: "golden-postcard", label: "Golden Postcard" },
  { value: "minimal-typewriter", label: "Minimal Typewriter" },
];

export function WriteLetterDialog({
  shareSlug,
  open,
  onClose,
  onCreated,
}: {
  shareSlug: string;
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [style, setStyle] = useState("classic-handwritten");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setTitle("");
    setRecipientName("");
    setAuthorName("");
    setBody("");
    setStyle("classic-handwritten");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}/letters`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-contributor-token": getOrCreateContributorToken(),
        },
        body: JSON.stringify({ title, recipientName, authorName, body, style }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Couldn't save your letter.");
        setSaving(false);
        return;
      }
      toast.success("Letter added.");
      reset();
      onCreated();
      onClose();
    } catch {
      setError("Network hiccup — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-soft sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-neutral-900">Write a letter</h2>
              <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 hover:bg-neutral-100 focus-ring">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <Input placeholder="Letter title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={100} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="To (recipient)" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required maxLength={40} />
                <Input placeholder="From (your name)" value={authorName} onChange={(e) => setAuthorName(e.target.value)} required maxLength={40} />
              </div>
              <TextArea
                placeholder="Write something they will want to read again."
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                maxLength={4000}
              />
              <div>
                <label className="mb-1.5 block text-xs font-medium text-neutral-600">Letter style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-neutral-200 px-3 text-sm focus-ring"
                >
                  {STYLES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Sending…" : "Save letter"}
              </Button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
