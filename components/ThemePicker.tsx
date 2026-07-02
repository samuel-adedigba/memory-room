"use client";

import { THEMES, THEME_IDS, ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (id: ThemeId) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Room theme">
      {THEME_IDS.map((id) => {
        const theme = THEMES[id];
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(id)}
            className={cn(
              "relative rounded-xl2 border p-3 text-left transition-all focus-ring",
              theme.background,
              selected ? "border-neutral-800 shadow-soft" : "border-transparent hover:border-neutral-200"
            )}
          >
            {selected && (
              <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-900 text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
            <div className={cn("text-xs font-semibold", theme.accent)}>{theme.label}</div>
            <div className="mt-1 text-[11px] text-neutral-500">{theme.description}</div>
          </button>
        );
      })}
    </div>
  );
}
