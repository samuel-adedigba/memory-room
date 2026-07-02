"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // In production, forward this to an error-tracking service.
    // eslint-disable-next-line no-console
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center">
      <AlertTriangle className="mb-4 h-10 w-10 text-neutral-300" />
      <h1 className="font-display text-2xl text-neutral-900">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-neutral-500">
        This wasn&apos;t your fault. Please try again — your memories are safe.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
