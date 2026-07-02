import Link from "next/link";
import { HeartCrack } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-blush-50 via-white to-lavender-50 px-4 text-center">
      <HeartCrack className="mb-4 h-10 w-10 text-neutral-300" />
      <h1 className="font-display text-2xl text-neutral-900">We couldn&apos;t find that room</h1>
      <p className="mt-2 max-w-sm text-sm text-neutral-500">
        The link might be mistyped, or the room may have been archived by its owner.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/enter">
          <Button variant="secondary">Try another code</Button>
        </Link>
        <Link href="/">
          <Button>Go home</Button>
        </Link>
      </div>
    </main>
  );
}
