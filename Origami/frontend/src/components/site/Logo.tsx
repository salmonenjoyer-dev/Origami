import React from "react";

/** Origami brand mark (from /logo/origami-logo-mono.svg) — monochrome, follows currentColor. */
export function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      {/* Left side: flat 2D sheet outline */}
      <polygon
        points="256,76 76,256 256,436"
        fill="none"
        stroke="currentColor"
        strokeWidth="22"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <line x1="76" y1="256" x2="256" y2="256" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeDasharray="24 16" />
      <line x1="166" y1="166" x2="256" y2="180" stroke="currentColor" strokeWidth="16" strokeLinecap="round" />
      <line x1="166" y1="346" x2="256" y2="332" stroke="currentColor" strokeWidth="16" strokeLinecap="round" />
      {/* Right side: folded volume facets via opacity */}
      <polygon points="256,76 416,148 340,226 256,180" fill="currentColor" fillOpacity={0.35} />
      <polygon points="256,180 340,226 340,346 256,256" fill="currentColor" fillOpacity={0.7} />
      <polygon points="340,226 436,184 436,304 340,346" fill="currentColor" fillOpacity={1} />
      <polygon points="256,256 340,346 256,436" fill="currentColor" fillOpacity={0.5} />
      {/* Central spine fold */}
      <line x1="256" y1="76" x2="256" y2="436" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <Logo className="w-7 h-7" />
      <span className="font-display text-[17px] font-semibold tracking-tight text-fg">Origami</span>
    </span>
  );
}

/** Full-colour mark for the studio header (ink background). */
export function ColourLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
      <path d="M18 5.3 5.3 18 18 30.7M5.3 18H18" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m18 5.3 11.3 5.1-5.4 5.5-5.9-3.2z" fill="#fff" />
      <path d="m18 12.7 5.9 3.2v8.4L18 18z" className="fill-pink" />
      <path d="m23.9 15.9 6.8-3v8.5l-6.8 2.9z" className="fill-yellow" />
      <path d="m18 18 5.9 6.3-5.9 6.4z" fill="#3f86f5" />
    </svg>
  );
}
