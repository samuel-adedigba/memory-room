import { TextareaHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-white text-neutral-800 placeholder:text-neutral-400 focus-ring focus:border-neutral-400 transition-colors resize-none",
        className
      )}
      {...props}
    />
  )
);
TextArea.displayName = "TextArea";
