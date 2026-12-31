"use client";

import React from "react";
import { ColourLogo } from "./site/Logo";

interface StudioHeaderProps {
  apiBase: string;
  backendOnline: boolean | null;
  isLoading: boolean;
  onLoadSample: () => void;
  onOpenGuide: () => void;
}

function ApiStatus({ online }: { online: boolean | null }) {
  const [dot, text] =
    online === null
      ? ["bg-paper/60 motion-safe:animate-pulse", "API connecting…"]
      : online
      ? ["bg-yellow", "API online"]
      : ["border-2 border-pink", "API offline"];
  return (
    <p role="status" className="flex items-center gap-2 text-base font-semibold whitespace-nowrap">
      <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full ${dot}`} />
      {text}
    </p>
  );
}

export function StudioHeader({ apiBase, backendOnline, isLoading, onLoadSample, onOpenGuide }: StudioHeaderProps) {
  const link =
    "inline-flex items-center min-h-11 text-base sm:text-[17px] font-semibold whitespace-nowrap underline-offset-4 decoration-2 hover:underline disabled:text-paper/60 disabled:no-underline disabled:cursor-not-allowed";
  return (
    <header className="shrink-0 min-h-16 flex flex-wrap items-center justify-between gap-x-6 px-4 sm:px-8 max-sm:pt-2.5 bg-ink text-paper [--ring:var(--yellow)]">
      <div className="flex items-center gap-x-[26px] max-sm:w-full max-sm:justify-between">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload resets the studio */}
        <a href="/" className="flex items-center gap-3 min-h-11">
          <ColourLogo />
          <h1 className="font-display font-normal text-2xl">Origami</h1>
        </a>
        <ApiStatus online={backendOnline} />
      </div>

      <nav aria-label="Studio" className="flex items-center gap-x-[30px] max-sm:w-full max-sm:justify-between max-sm:gap-x-3">
        <button type="button" onClick={onLoadSample} disabled={isLoading} className={link}>
          Load demo model
        </button>
        <button type="button" onClick={onOpenGuide} aria-haspopup="dialog" className={link}>
          Guide &amp; FAQ
        </button>
        <a href={`${apiBase}/docs`} target="_blank" rel="noreferrer" className={link}>
          API docs
        </a>
      </nav>
    </header>
  );
}
