import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-200 bg-white text-neutral-800 placeholder:text-neutral-400 focus-ring focus:border-neutral-400 transition-colors",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
