import Link from "next/link";
import { notFound } from "next/navigation";
import { Image as ImageIcon, Clock, Mail, Share2, Settings, PlusCircle } from "lucide-react";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { RoomAccessGate } from "@/components/RoomAccessGate";
import { ParticipantAvatarStack } from "@/components/ParticipantAvatarStack";
import { SpecialDateCard } from "@/components/SpecialDateCard";
import { getTheme } from "@/lib/themes";
import { Memory } from "@/models/Memory";
import { Letter } from "@/models/Letter";

export const dynamic = "force-dynamic";

export default async function RoomHomePage({ params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) notFound();

  if (permission === "none") {
    return <RoomAccessGate shareSlug={room.shareSlug} roomTitleHint={room.title} />;
  }

  const [memoryCount, letterCount] = await Promise.all([
    Memory.countDocuments({ roomId: room._id, deletedAt: null }),
    Letter.countDocuments({ roomId: room._id, deletedAt: null }),
  ]);

  const theme = getTheme(room.theme);
  const isOwner = permission === "owner";

  return (
    <main className={`min-h-screen ${theme.background}`}>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:py-16">
        <div className={`rounded-3xl p-7 sm:p-9 ${theme.cardClass}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl text-neutral-900">{room.title}</h1>
              {room.description && <p className="mt-2 text-neutral-600">{room.description}</p>}
            </div>
            {isOwner && (
              <Link
                href={`/r/${room.shareSlug}/settings`}
                aria-label="Room settings"
                className="rounded-xl p-2 text-neutral-400 hover:bg-white/70 hover:text-neutral-700 focus-ring"
              >
                <Settings className="h-5 w-5" />
              </Link>
            )}
          </div>

          <div className="mt-4">
            <ParticipantAvatarStack names={room.participantNames} />
          </div>

          <div className="mt-5 flex gap-4 text-sm text-neutral-500">
            <span>{memoryCount} {memoryCount === 1 ? "memory" : "memories"}</span>
            <span>·</span>
            <span>{letterCount} {letterCount === 1 ? "letter" : "letters"}</span>
          </div>

          {room.specialDates?.length > 0 && (
            <div className="mt-6 space-y-2">
              {room.specialDates.map((d: any, i: number) => (
                <SpecialDateCard key={i} date={d} />
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <QuickAction
            href={`/r/${room.shareSlug}/gallery`}
            icon={<PlusCircle className="h-5 w-5" />}
            label="Add Memory"
            accentClass={theme.buttonClass}
          />
          <QuickAction href={`/r/${room.shareSlug}/letters`} icon={<Mail className="h-5 w-5" />} label="Write a Letter" />
          <QuickAction href={`/r/${room.shareSlug}/gallery`} icon={<ImageIcon className="h-5 w-5" />} label="View Gallery" />
          <QuickAction href={`/r/${room.shareSlug}/timeline`} icon={<Clock className="h-5 w-5" />} label="View Timeline" />
        </div>

        <div className="mt-3">
          <QuickAction href={`/r/${room.shareSlug}/share`} icon={<Share2 className="h-5 w-5" />} label="Share Room" full />
        </div>
      </div>
    </main>
  );
}

function QuickAction({
  href,
  icon,
  label,
  accentClass,
  full,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  accentClass?: string;
  full?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex ${full ? "" : "flex-col"} items-center justify-center gap-2 rounded-2xl border border-white/60 bg-white/70 px-4 py-5 text-center shadow-soft transition-transform hover:-translate-y-0.5 focus-ring`}
    >
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentClass ?? "bg-neutral-100 text-neutral-600"}`}>
        {icon}
      </span>
      <span className="text-sm font-medium text-neutral-700">{label}</span>
    </Link>
  );
}
