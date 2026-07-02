"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, UploadCloud, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";
import { getOrCreateContributorToken, formatBytes } from "@/lib/utils";
import { toast } from "sonner";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 5 * 60;

type QueuedFile = {
  file: File;
  mediaType: "image" | "video";
  previewUrl: string;
  caption: string;
  progress: number; // 0-100
  status: "queued" | "uploading" | "done" | "error";
  errorMessage?: string;
};

export function MemoryUploadDialog({
  shareSlug,
  open,
  onClose,
  onUploaded,
}: {
  shareSlug: string;
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
}) {
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next: QueuedFile[] = [];
    for (const file of Array.from(fileList)) {
      const mediaType: "image" | "video" = file.type.startsWith("video/") ? "video" : "image";
      const maxBytes = mediaType === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
      if (file.size > maxBytes) {
        toast.error(`${file.name} is too large (${mediaType === "image" ? "15 MB" : "100 MB"} max).`);
        continue;
      }
      next.push({
        file,
        mediaType,
        previewUrl: URL.createObjectURL(file),
        caption: "",
        progress: 0,
        status: "queued",
      });
    }
    setQueue((prev) => [...prev, ...next]);
  }

  function updateCaption(i: number, caption: string) {
    setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, caption } : q)));
  }

  function removeQueued(i: number) {
    setQueue((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function uploadOne(item: QueuedFile, i: number) {
    // Video duration check (client-side pre-check; server also validates size/type).
    if (item.mediaType === "video") {
      const duration = await getVideoDuration(item.file).catch(() => null);
      if (duration && duration > MAX_VIDEO_SECONDS) {
        setQueue((prev) =>
          prev.map((q, idx) => (idx === i ? { ...q, status: "error", errorMessage: "Video is longer than 5 minutes." } : q))
        );
        return;
      }
    }

    setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, status: "uploading" } : q)));

    try {
      const sigRes = await fetch(`/api/rooms/${shareSlug}/uploads/signature`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: item.mediaType,
          originalFilename: item.file.name,
          mimeType: item.file.type,
          bytes: item.file.size,
        }),
      });
      const sigData = await sigRes.json();
      if (!sigRes.ok) throw new Error(sigData.error || "Upload wasn't approved.");
      const sig = sigData.signature;

      const form = new FormData();
      form.append("file", item.file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);
      form.append("public_id", sig.publicId);
      form.append("eager", sig.eager);

      const cloudinaryResult = await xhrUpload(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/${item.mediaType}/upload`,
        form,
        (pct) => setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, progress: pct } : q)))
      );

      const optimizedUrl = cloudinaryResult.secure_url as string;
      const thumbnailUrl = (cloudinaryResult.eager?.[0]?.secure_url as string) || optimizedUrl;

      const saveRes = await fetch(`/api/rooms/${shareSlug}/memories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-contributor-token": getOrCreateContributorToken(),
        },
        body: JSON.stringify({
          mediaType: item.mediaType,
          cloudinaryPublicId: cloudinaryResult.public_id,
          optimizedUrl,
          thumbnailUrl,
          downloadUrl: optimizedUrl,
          originalFilename: item.file.name,
          bytes: item.file.size,
          mimeType: item.file.type,
          width: cloudinaryResult.width,
          height: cloudinaryResult.height,
          duration: cloudinaryResult.duration,
          caption: item.caption || undefined,
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error || "Couldn't save this memory.");

      setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, status: "done", progress: 100 } : q)));
    } catch (err: any) {
      setQueue((prev) =>
        prev.map((q, idx) => (idx === i ? { ...q, status: "error", errorMessage: err.message || "Upload failed" } : q))
      );
    }
  }

  async function uploadAll() {
    setUploading(true);
    for (let i = 0; i < queue.length; i++) {
      if (queue[i].status === "queued") {
        // eslint-disable-next-line no-await-in-loop
        await uploadOne(queue[i], i);
      }
    }
    setUploading(false);
    const anyDone = queue.some((q) => q.status === "done");
    if (anyDone) {
      toast.success("Memories added.");
      onUploaded();
    }
  }

  function handleClose() {
    if (uploading) return;
    setQueue([]);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Add a memory"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-soft sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-neutral-900">Add a memory</h2>
              <button aria-label="Close" onClick={handleClose} className="rounded-lg p-1.5 hover:bg-neutral-100 focus-ring">
                <X className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-neutral-200 py-8 text-neutral-400 hover:border-blush-300 hover:text-blush-500 focus-ring"
            >
              <UploadCloud className="h-6 w-6" />
              <span className="text-sm">Tap to choose photos or videos</span>
              <span className="text-xs text-neutral-400">Images up to 15 MB · Videos up to 100 MB / 5 min</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {queue.length > 0 && (
              <ul className="mt-5 space-y-4">
                {queue.map((item, i) => (
                  <li key={i} className="flex gap-3 rounded-xl border border-neutral-100 p-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                      {item.mediaType === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <video src={item.previewUrl} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-neutral-500">
                          {item.file.name} · {formatBytes(item.file.size)}
                        </p>
                        {item.status === "queued" && (
                          <button
                            aria-label="Remove"
                            onClick={() => removeQueued(i)}
                            className="text-neutral-400 hover:text-red-500 focus-ring rounded"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <TextArea
                        placeholder="Add a caption (optional)"
                        rows={1}
                        value={item.caption}
                        disabled={item.status !== "queued"}
                        onChange={(e) => updateCaption(i, e.target.value)}
                        className="mt-1.5 text-sm"
                      />
                      {item.status === "uploading" && (
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                          <div className="h-full bg-blush-400 transition-all" style={{ width: `${item.progress}%` }} />
                        </div>
                      )}
                      {item.status === "done" && <p className="mt-1 text-xs text-green-600">Saved ✓</p>}
                      {item.status === "error" && (
                        <p className="mt-1 text-xs text-red-500">{item.errorMessage}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={handleClose} disabled={uploading}>
                {queue.some((q) => q.status === "done") ? "Done" : "Cancel"}
              </Button>
              <Button
                onClick={uploadAll}
                disabled={uploading || queue.every((q) => q.status !== "queued")}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading…
                  </>
                ) : (
                  "Upload"
                )}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function xhrUpload(url: string, form: FormData, onProgress: (pct: number) => void): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error("Upload to storage failed. Please try again."));
      }
    };
    xhr.onerror = () => reject(new Error("Connection interrupted during upload."));
    xhr.send(form);
  });
}

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.onerror = () => reject(new Error("Could not read video"));
    video.src = URL.createObjectURL(file);
  });
}
