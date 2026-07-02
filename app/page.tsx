import Link from "next/link";
import { Heart, QrCode, Image as ImageIcon, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sparkles } from "@/components/Sparkles";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-blush-50 via-white to-lavender-50">
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pt-20 pb-16 text-center sm:pt-28 sm:pb-24">
        <Sparkles />
        <div className="relative mx-auto max-w-2xl">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blush-400/90 text-white shadow-soft">
            <Heart className="h-7 w-7" fill="currentColor" strokeWidth={0} />
          </div>
          <h1 className="font-display text-4xl leading-tight text-neutral-900 sm:text-5xl">
            Memory Room
          </h1>
          <p className="mt-5 text-lg text-neutral-600 sm:text-xl">
            A small private place for the moments you never want to lose.
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm text-neutral-500">
            No accounts, no feeds, no noise. Just a room, a code, and the two (or few) of you.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/create">
              <Button size="lg" className="w-full sm:w-auto">Create a Memory Room</Button>
            </Link>
            <Link href="/enter">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                Enter a Memory Room
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-4xl px-6 pb-20">
        <h2 className="text-center font-display text-2xl text-neutral-900">How it works</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <HowStep
            icon={<Heart className="h-5 w-5" />}
            title="Create a room"
            body="Give it a name, add the people it's for, pick a theme you love."
          />
          <HowStep
            icon={<QrCode className="h-5 w-5" />}
            title="Share the code"
            body="Send the room code or QR code — that's the only key anyone needs."
          />
          <HowStep
            icon={<ImageIcon className="h-5 w-5" />}
            title="Fill it together"
            body="Add photos, videos, notes, and letters, any time, from any phone."
          />
        </div>
      </section>

      {/* QR visual */}
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <div className="grid items-center gap-8 rounded-3xl border border-blush-100 bg-white/70 p-8 shadow-soft sm:grid-cols-2 sm:p-12">
          <div>
            <h3 className="font-display text-2xl text-neutral-900">One scan, one room</h3>
            <p className="mt-3 text-neutral-600">
              Every room gets its own QR code and short room code, like{" "}
              <span className="rounded-md bg-blush-50 px-2 py-1 font-mono text-sm text-blush-600">BLOOM-7K9P-X4</span>.
              Print it, stick it somewhere, or just send it in a text.
            </p>
            <div className="mt-5 flex items-center gap-2 text-sm text-neutral-500">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Private by link and code — anyone who has it can view and add memories.
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="flex h-40 w-40 items-center justify-center rounded-2xl border-4 border-white bg-neutral-900 shadow-soft sm:h-48 sm:w-48">
              <QrCode className="h-24 w-24 text-white sm:h-28 sm:w-28" strokeWidth={1} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 pb-24 text-center">
        <Mail className="mx-auto h-6 w-6 text-neutral-400" />
        <p className="mt-3 text-neutral-500">
          &ldquo;Write something they will want to read again.&rdquo; — that&apos;s the whole idea.
        </p>
      </section>

      <footer className="border-t border-neutral-100 px-6 py-8 text-center text-xs text-neutral-400">
        Memory Room is not end-to-end encrypted. Rooms are private by link and code — read more in{" "}
        <Link href="/enter" className="underline">
          how sharing works
        </Link>
        .
      </footer>
    </main>
  );
}

function HowStep({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl bg-white/70 p-6 text-center shadow-soft border border-blush-50">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blush-100 text-blush-600">
        {icon}
      </div>
      <h3 className="font-medium text-neutral-900">{title}</h3>
      <p className="mt-1.5 text-sm text-neutral-500">{body}</p>
    </div>
  );
}
