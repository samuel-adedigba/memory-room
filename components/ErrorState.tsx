import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ErrorState({
  title = "Something didn't work",
  body = "Please try again in a moment.",
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50/60 px-6 py-14 text-center">
      <AlertTriangle className="mb-3 h-8 w-8 text-red-400" />
      <h3 className="font-medium text-neutral-800">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-neutral-500">{body}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
