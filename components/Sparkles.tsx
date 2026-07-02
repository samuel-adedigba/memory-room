"use client";

import { motion } from "framer-motion";

const DOTS = [
  { top: "10%", left: "8%", size: 10, delay: 0 },
  { top: "20%", left: "85%", size: 14, delay: 0.6 },
  { top: "65%", left: "5%", size: 8, delay: 1.1 },
  { top: "75%", left: "90%", size: 12, delay: 0.3 },
  { top: "40%", left: "50%", size: 6, delay: 1.6 },
];

/**
 * Purely decorative, low-cost floating dots for hero sections. Motion is
 * skipped entirely for users with prefers-reduced-motion via the
 * `motion-reduce:animate-none` utility + CSS override in globals.css.
 */
export function Sparkles({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`} aria-hidden="true">
      {DOTS.map((dot, i) => (
        <motion.span
          key={i}
          className="sparkle-dot text-blush-400 motion-reduce:animate-none"
          style={{ top: dot.top, left: dot.left, width: dot.size, height: dot.size }}
          animate={{ y: [0, -14, 0], opacity: [0.25, 0.5, 0.25] }}
          transition={{ duration: 5 + i, repeat: Infinity, delay: dot.delay, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
