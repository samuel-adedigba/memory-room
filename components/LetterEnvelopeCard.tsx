import Link from "next/link";
import { Mail } from "lucide-react";
import { format } from "date-fns";

const STYLE_CLASSES: Record<string, string> = {
  "classic-handwritten": "bg-[#fdfaf3] border-amber-200 text-amber-900",
  "soft-pink-note": "bg-blush-50 border-blush-200 text-blush-700",
  "lavender-stationery": "bg-lavender-50 border-lavender-200 text-lavender-700",
  "golden-postcard": "bg-gold-50 border-gold-200 text-gold-700",
  "minimal-typewriter": "bg-neutral-50 border-neutral-300 text-neutral-700",
};

export function LetterEnvelopeCard({
  shareSlug,
  letter,
}: {
  shareSlug: string;
  letter: {
    publicId: string;
    title: string;
    recipientName: string;
    authorName: string;
    style: string;
    createdAt: string;
  };
}) {
  const styleClass = STYLE_CLASSES[letter.style] || STYLE_CLASSES["classic-handwritten"];
  return (
    <Link
      href={`/r/${shareSlug}/letters/${letter.publicId}`}
      className={`flex items-center gap-3 rounded-2xl border p-4 shadow-soft transition-transform hover:-translate-y-0.5 focus-ring ${styleClass}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/70">
        <Mail className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="truncate font-display text-base">{letter.title}</div>
        <div className="truncate text-xs opacity-70">
          For {letter.recipientName} · from {letter.authorName}
        </div>
        <div className="mt-0.5 text-[11px] opacity-50">{format(new Date(letter.createdAt), "MMM d, yyyy")}</div>
      </div>
    </Link>
  );
}
