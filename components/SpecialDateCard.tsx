import { format } from "date-fns";
import { CalendarHeart } from "lucide-react";

const LABELS: Record<string, string> = {
  anniversary: "Anniversary",
  birthday: "Birthday",
  "friendship-date": "Friendship date",
  graduation: "Graduation",
  other: "Special date",
};

export function SpecialDateCard({ date }: { date: { label: string; customLabel?: string; date: string | Date } }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-100 bg-white/70 px-4 py-3">
      <CalendarHeart className="h-5 w-5 shrink-0 text-blush-500" />
      <div>
        <div className="text-sm font-medium text-neutral-800">
          {date.customLabel || LABELS[date.label] || "Special date"}
        </div>
        <div className="text-xs text-neutral-500">{format(new Date(date.date), "MMMM d, yyyy")}</div>
      </div>
    </div>
  );
}
