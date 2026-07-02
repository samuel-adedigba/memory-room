"use client";

import { useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { MemoryItem } from "@/components/MemoryCard";

export function MediaViewerModal({
  items,
  index,
  onClose,
  onNavigate,
  onDelete,
  canManage,
}: {
  items: MemoryItem[];
  index: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onDelete?: (item: MemoryItem) => void;
  canManage?: (item: MemoryItem) => boolean;
}) {
  const item = items[index];

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < items.length - 1) onNavigate(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
    },
    [index, items.length, onClose, onNavigate]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  if (!item) return null;

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Memory viewer"
        className="fixed inset-0 z-50 flex flex-col bg-black/90"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <div className="flex items-center justify-between p-4 text-white" onClick={(e) => e.stopPropagation()}>
          <div className="text-sm">
            <div>{item.contributorName || "Someone"}</div>
            <div className="text-xs text-white/60">{format(new Date(item.createdAt), "MMMM d, yyyy")}</div>
          </div>
          <div className="flex items-center gap-1">
            <a
              href={item.optimizedUrl}
              download
              aria-label="Download"
              className="rounded-lg p-2 hover:bg-white/10 focus-ring"
            >
              <Download className="h-5 w-5" />
            </a>
            {onDelete && (!canManage || canManage(item)) && (
              <button
                aria-label="Delete"
                onClick={() => onDelete(item)}
                className="rounded-lg p-2 hover:bg-white/10 focus-ring"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            )}
            <button aria-label="Close" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10 focus-ring">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 pb-6" onClick={(e) => e.stopPropagation()}>
          {index > 0 && (
            <button
              aria-label="Previous"
              onClick={() => onNavigate(index - 1)}
              className="absolute left-2 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus-ring sm:left-4"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          {item.mediaType === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.optimizedUrl} alt={item.caption || "Memory"} className="max-h-[75vh] max-w-full rounded-lg object-contain" />
          ) : (
            <video src={item.optimizedUrl} controls autoPlay className="max-h-[75vh] max-w-full rounded-lg" />
          )}

          {index < items.length - 1 && (
            <button
              aria-label="Next"
              onClick={() => onNavigate(index + 1)}
              className="absolute right-2 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus-ring sm:right-4"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>

        {item.caption && (
          <p className="px-6 pb-6 text-center text-sm text-white/80" onClick={(e) => e.stopPropagation()}>
            {item.caption}
          </p>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
