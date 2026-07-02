"use client";

import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { format } from "date-fns";

export type MemoryItem = {
  publicId: string;
  mediaType: "image" | "video";
  optimizedUrl: string;
  thumbnailUrl: string;
  caption?: string;
  contributorName?: string;
  duration?: number;
  createdAt: string;
};

export function MemoryCard({ item, onOpen }: { item: MemoryItem; onOpen: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      className="group relative block w-full overflow-hidden rounded-xl2 bg-white p-2 pb-4 text-left shadow-soft border border-neutral-100 focus-ring"
    >
      <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.thumbnailUrl}
          alt={item.caption || "A shared memory"}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {item.mediaType === "video" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-800">
              <Play className="h-4 w-4" fill="currentColor" />
            </span>
            {item.duration && (
              <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                {Math.floor(item.duration / 60)}:{String(Math.round(item.duration % 60)).padStart(2, "0")}
              </span>
            )}
          </div>
        )}
      </div>
      {item.caption && <p className="mt-2 line-clamp-2 px-1 text-xs text-neutral-600">{item.caption}</p>}
      <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-neutral-400">
        <span>{item.contributorName || "Someone"}</span>
        <span>{format(new Date(item.createdAt), "MMM d")}</span>
      </div>
    </motion.button>
  );
}
