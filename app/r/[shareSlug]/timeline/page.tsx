"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Image as ImageIcon, Mail, Play } from "lucide-react";
import { format } from "date-fns";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";

type TimelineEntry =
  | { kind: "memory"; date: string; publicId: string; mediaType: "image" | "video"; thumbnailUrl: string; caption?: string; contributorName?: string }
  | { kind: "letter"; date: string; publicId: string; title: string; recipientName: string; authorName: string };

export default function TimelinePage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setErrored(false);
      try {
        const [memRes, letterRes] = await Promise.all([
          fetch(`/api/rooms/${shareSlug}/memories?pageSize=48&sort=memoryDate`),
          fetch(`/api/rooms/${shareSlug}/letters`),
        ]);
        if (!memRes.ok || !letterRes.ok) throw new Error();
        const memData = await memRes.json();
        const letterData = await letterRes.json();

        const memoryEntries: TimelineEntry[] = memData.items.map((m: any) => ({
          kind: "memory" as const,
          date: m.memoryDate || m.createdAt,
          publicId: m.publicId,
          mediaType: m.mediaType,
          thumbnailUrl: m.thumbnailUrl,
          caption: m.caption,
          contributorName: m.contributorName,
        }));
        const letterEntries: TimelineEntry[] = letterData.items.map((l: any) => ({
          kind: "letter" as const,
          date: l.letterDate || l.createdAt,
          publicId: l.publicId,
          title: l.title,
          recipientName: l.recipientName,
          authorName: l.authorName,
        }));

        const merged = [...memoryEntries, ...letterEntries].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        if (!cancelled) setEntries(merged);
      } catch {
        if (!cancelled) setErrored(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [shareSlug]);

  const groups = groupByMonth(entries);

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-gold-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <Link href={`/r/${shareSlug}`} className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
          <ArrowLeft className="h-4 w-4" /> Room
        </Link>
        <h1 className="mt-5 font-display text-2xl text-neutral-900 sm:text-3xl">Timeline</h1>

        <div className="mt-8">
          {loading && (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-neutral-100" />
              ))}
            </div>
          )}

          {!loading && errored && <ErrorState body="We couldn't load the timeline. Please try again." />}

          {!loading && !errored && entries.length === 0 && (
            <EmptyState icon={Clock} title="This room is waiting for its story." body="Add memories and letters, and your timeline will fill in here." />
          )}

          {!loading &&
            !errored &&
            groups.map(([month, monthEntries]) => (
              <div key={month} className="mb-8">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">{month}</h2>
                <ol className="space-y-3 border-l-2 border-neutral-100 pl-5">
                  {monthEntries.map((entry) => (
                    <li key={`${entry.kind}-${entry.publicId}`} className="relative">
                      <span className="absolute -left-[27px] top-2 h-2.5 w-2.5 rounded-full bg-blush-400" />
                      {entry.kind === "memory" ? (
                        <Link
                          href={`/r/${shareSlug}/gallery`}
                          className="flex items-center gap-3 rounded-xl bg-white/70 p-3 shadow-soft hover:bg-white focus-ring"
                        >
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={entry.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                            {entry.mediaType === "video" && (
                              <Play className="absolute inset-0 m-auto h-4 w-4 text-white" fill="white" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm text-neutral-700">{entry.caption || "A shared memory"}</p>
                            <p className="text-xs text-neutral-400">
                              {entry.contributorName || "Someone"} · {format(new Date(entry.date), "MMM d")}
                            </p>
                          </div>
                          <ImageIcon className="ml-auto h-4 w-4 shrink-0 text-neutral-300" />
                        </Link>
                      ) : (
                        <Link
                          href={`/r/${shareSlug}/letters/${entry.publicId}`}
                          className="flex items-center gap-3 rounded-xl bg-white/70 p-3 shadow-soft hover:bg-white focus-ring"
                        >
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-lavender-50 text-lavender-500">
                            <Mail className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm text-neutral-700">{entry.title}</p>
                            <p className="text-xs text-neutral-400">
                              For {entry.recipientName} · {format(new Date(entry.date), "MMM d")}
                            </p>
                          </div>
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
        </div>
      </div>
    </main>
  );
}

function groupByMonth(entries: TimelineEntry[]): [string, TimelineEntry[]][] {
  const map = new Map<string, TimelineEntry[]>();
  for (const entry of entries) {
    const key = format(new Date(entry.date), "MMMM yyyy");
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(entry);
  }
  return Array.from(map.entries());
}
