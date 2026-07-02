"use client";

import { forwardRef } from "react";
import { Input } from "@/components/ui/Input";

/**
 * Free-text room code input. Kept as a single field (rather than boxed
 * segments) so pasting a full code like "BLOOM-7K9P-X4" just works.
 */
export const RoomCodeInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  (props, ref) => (
    <Input
      ref={ref}
      inputMode="text"
      autoCapitalize="characters"
      autoCorrect="off"
      spellCheck={false}
      placeholder="BLOOM-7K9P-X4"
      className="text-center font-mono text-lg tracking-wider uppercase"
      {...props}
    />
  )
);
RoomCodeInput.displayName = "RoomCodeInput";
