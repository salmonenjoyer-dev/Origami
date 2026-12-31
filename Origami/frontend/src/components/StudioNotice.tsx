import React from "react";

const TONES = {
  error: { role: "alert", title: "Error", colours: "bg-pink" },
  notice: { role: "status", title: "Notice", colours: "bg-grey" },
} as const;

/** Full-width message bar under the header. */
export function StudioNotice({ tone, children, onDismiss }: { tone: keyof typeof TONES; children: React.ReactNode; onDismiss: () => void }) {
  const { role, title, colours } = TONES[tone];
  return (
    <div className={`relative z-30 shrink-0 flex items-center justify-between gap-4 px-4 sm:px-8 py-1.5 border-b-3 border-ink text-ink ${colours}`}>
      <p role={role} className="min-w-0 break-words text-lg leading-6 font-semibold">
        <strong className="font-bold">{title}:</strong> {children}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 h-11 px-4 border-3 border-ink bg-paper text-base font-bold hover:bg-ink hover:text-paper"
      >
        Dismiss
      </button>
    </div>
  );
}
