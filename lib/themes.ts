export type ThemeId =
  | "soft-pink-diary"
  | "lavender-night"
  | "golden-memories"
  | "sunset-scrapbook"
  | "blue-friendship-journal"
  | "minimal-monochrome-film";

export type Theme = {
  id: ThemeId;
  label: string;
  description: string;
  background: string; // tailwind gradient classes
  accent: string; // tailwind text/border accent
  buttonClass: string;
  cardClass: string;
  letterClass: string;
};

export const THEMES: Record<ThemeId, Theme> = {
  "soft-pink-diary": {
    id: "soft-pink-diary",
    label: "Soft Pink Diary",
    description: "Warm blush tones, like a well-loved diary.",
    background: "bg-gradient-to-b from-blush-50 via-white to-blush-100",
    accent: "text-blush-600",
    buttonClass: "bg-blush-400 hover:bg-blush-600 text-white",
    cardClass: "bg-white/80 border border-blush-100 shadow-soft",
    letterClass: "bg-[#fff8f5] border border-blush-100",
  },
  "lavender-night": {
    id: "lavender-night",
    label: "Lavender Night",
    description: "Dreamy purples for quiet, late-night memories.",
    background: "bg-gradient-to-b from-lavender-50 via-white to-lavender-100",
    accent: "text-lavender-600",
    buttonClass: "bg-lavender-400 hover:bg-lavender-600 text-white",
    cardClass: "bg-white/80 border border-lavender-100 shadow-soft",
    letterClass: "bg-[#f9f7ff] border border-lavender-100",
  },
  "golden-memories": {
    id: "golden-memories",
    label: "Golden Memories",
    description: "Sepia-warm and nostalgic, like an old photo album.",
    background: "bg-gradient-to-b from-gold-50 via-white to-gold-100",
    accent: "text-gold-600",
    buttonClass: "bg-gold-400 hover:bg-gold-600 text-white",
    cardClass: "bg-white/80 border border-gold-100 shadow-soft",
    letterClass: "bg-[#fffaf0] border border-gold-100",
  },
  "sunset-scrapbook": {
    id: "sunset-scrapbook",
    label: "Sunset Scrapbook",
    description: "Peachy orange tones for golden-hour memories.",
    background: "bg-gradient-to-b from-sunset-50 via-white to-sunset-100",
    accent: "text-sunset-600",
    buttonClass: "bg-sunset-400 hover:bg-sunset-600 text-white",
    cardClass: "bg-white/80 border border-sunset-100 shadow-soft",
    letterClass: "bg-[#fff6ef] border border-sunset-100",
  },
  "blue-friendship-journal": {
    id: "blue-friendship-journal",
    label: "Blue Friendship Journal",
    description: "Calm sky blues, easygoing and bright.",
    background: "bg-gradient-to-b from-skyfriend-50 via-white to-skyfriend-100",
    accent: "text-skyfriend-600",
    buttonClass: "bg-skyfriend-400 hover:bg-skyfriend-600 text-white",
    cardClass: "bg-white/80 border border-skyfriend-100 shadow-soft",
    letterClass: "bg-[#f4faff] border border-skyfriend-100",
  },
  "minimal-monochrome-film": {
    id: "minimal-monochrome-film",
    label: "Minimal Monochrome Film",
    description: "Quiet blacks, whites, and greys. Film-grain simple.",
    background: "bg-gradient-to-b from-mono-50 via-white to-mono-100",
    accent: "text-mono-600",
    buttonClass: "bg-mono-600 hover:bg-black text-white",
    cardClass: "bg-white/90 border border-mono-100 shadow-soft",
    letterClass: "bg-white border border-mono-100",
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export function getTheme(id: string | undefined | null): Theme {
  if (id && id in THEMES) return THEMES[id as ThemeId];
  return THEMES["soft-pink-diary"];
}
