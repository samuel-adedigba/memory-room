"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ImageOff, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MemoryCard, MemoryItem } from "@/components/MemoryCard";
import { MediaViewerModal } from "@/components/MediaViewerModal";
import { MemoryUploadDialog } from "@/components/MemoryUploadDialog";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { getOrCreateContributorToken } from "@/lib/utils";
import { toast } from "sonner";

export default function GalleryPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MemoryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErrored(false);
    try {
      const res = await fetch(`/api/rooms/${shareSlug}/memories?pageSize=48`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setItems(data.items);
    } catch {
      setErrored(true);
    } finally {
      setLoading(false);
    }
  }, [shareSlug]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/memories/${pendingDelete.publicId}`, {
        method: "DELETE",
        headers: { "x-contributor-token": getOrCreateContributorToken() },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Couldn't delete that memory.");
      } else {
        setItems((prev) => prev.filter((i) => i.publicId !== pendingDelete.publicId));
        setViewerIndex(null);
        toast.success("Memory deleted.");
      }
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-neutral-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <Link
            href={`/r/${shareSlug}`}
            className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800"
          >
            <ArrowLeft className="h-4 w-4" /> Room
          </Link>
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" /> Add Memory
          </Button>
        </div>

        <h1 className="mt-5 font-display text-2xl text-neutral-900 sm:text-3xl">Gallery</h1>

        <div className="mt-6">
          {loading && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded-xl2 bg-neutral-100" />
              ))}
            </div>
          )}

          {!loading && errored && <ErrorState onRetry={load} body="We couldn't load the gallery. Please try again." />}

          {!loading && !errored && items.length === 0 && (
            <EmptyState
              icon={ImageOff}
              title="Your first memory belongs here."
              body="Add a photo or video and it'll show up right in this space."
              action={<Button onClick={() => setUploadOpen(true)}>Add Memory</Button>}
            />
          )}

          {!loading && !errored && items.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item, i) => (
                <MemoryCard key={item.publicId} item={item} onOpen={() => setViewerIndex(i)} />
              ))}
            </div>
          )}
        </div>
      </div>

      <MemoryUploadDialog
        shareSlug={shareSlug}
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={load}
      />

      {viewerIndex !== null && (
        <MediaViewerModal
          items={items}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onNavigate={setViewerIndex}
          onDelete={(item) => setPendingDelete(item)}
        />
      )}

      <ConfirmDeleteDialog
        open={!!pendingDelete}
        title="Delete this memory?"
        body="This can't be undone. The photo or video will be removed for everyone in the room."
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </main>
  );
}
