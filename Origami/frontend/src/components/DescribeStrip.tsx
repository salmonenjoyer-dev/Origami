"use client";

import React from "react";
import { STYLE_CHIPS, hasStyle, toggleStyle } from "./presets";
import { Icon } from "./Icon";
import { StepHeading } from "./StepHeading";
import { TornEdge } from "./TornEdge";

interface DescribeStripProps {
  prompt: string;
  setPrompt: (value: string) => void;
  removeBackground: boolean;
  setRemoveBackground: (value: boolean) => void;
  isLoading: boolean;
  /** False until there is a drawing to send. */
  canGenerate: boolean;
  onGenerate: () => void;
}

export function DescribeStrip({
  prompt,
  setPrompt,
  removeBackground,
  setRemoveBackground,
  isLoading,
  canGenerate,
  onGenerate,
}: DescribeStripProps) {
  return (
    <section
      data-strip
      aria-label="Step 2, describe"
      className="relative z-10 min-h-0 min-w-0 bg-yellow text-ink"
    >
      <div className="strip-scroll lg:h-full lg:overflow-y-auto">
        <div className="flex flex-col lg:min-h-full px-4 sm:px-8 lg:pl-[42px] lg:pr-5 pt-10 lg:pt-[18px] pb-6 lg:pb-8 short:pt-2.5 short:pb-5">
          <div className="flex items-center lg:h-[calc(clamp(32px,3.2vw,46px)*1.45)] mb-3 lg:mb-[11px] short:mb-1">
            <StepHeading className="text-[40px] lg:text-[clamp(32px,2.78vw,40px)]">2 Describe</StepHeading>
          </div>

          <label htmlFor="prompt" className="sr-only">
            What did you draw?
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A ceramic mug with a handle"
            disabled={isLoading}
            className="h-36 lg:h-auto lg:flex-1 lg:min-h-[96px] short:min-h-[76px] resize-none rounded-none border-3 border-ink bg-paper p-3.5 short:px-3 short:py-2 text-2xl leading-[1.25] short:text-xl placeholder:text-ink/60 disabled:bg-grey"
          />

          <fieldset disabled={isLoading} className="contents">
            <legend className="sr-only">Style</legend>
            <h3 aria-hidden="true" className="mt-5 short:mt-2 mb-1.5 short:mb-1 text-lg leading-6 font-bold">
              Pick a style
            </h3>
            <div>
              {STYLE_CHIPS.map((style) => {
                const on = hasStyle(prompt, style);
                return (
                  <label
                    key={style}
                    className={`relative flex items-center gap-3 h-11 short:h-9 px-3.5 text-xl font-semibold cursor-pointer has-[:disabled]:cursor-not-allowed has-[:focus-visible]:z-10 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue ${
                      on ? "bg-ink text-yellow" : "hover:bg-ink/10"
                    }`}
                  >
                    <input type="checkbox" checked={on} onChange={() => setPrompt(toggleStyle(prompt, style))} className="sr-only" />
                    <span
                      aria-hidden="true"
                      className={`grid place-items-center w-[22px] h-[22px] shrink-0 ${on ? "bg-yellow text-ink" : "bg-paper border-[2.5px] border-ink"}`}
                    >
                      {on && <Icon name="check" className="w-[18px] h-[18px]" strokeWidth={3.4} />}
                    </span>
                    {style}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="flex items-center justify-between gap-3 min-h-11 mt-5 lg:mt-[26px] short:mt-1 text-xl lg:text-base xl:text-xl !leading-6 font-bold cursor-pointer">
            Remove background
            <span className="relative shrink-0 w-[54px] h-[30px]">
              <input
                type="checkbox"
                role="switch"
                checked={removeBackground}
                onChange={(e) => setRemoveBackground(e.target.checked)}
                disabled={isLoading}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-3 border-ink bg-paper peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue"
              />
              <span
                aria-hidden="true"
                className="absolute left-1 top-1 w-[22px] h-[22px] rounded-full bg-ink transition-transform peer-checked:translate-x-6 peer-checked:bg-yellow motion-reduce:transition-none"
              />
            </span>
          </label>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate || isLoading}
            className="mt-5 short:mt-1.5 h-[120px] lg:h-[138px] short:h-[84px] shrink-0 flex flex-col items-center justify-center gap-1 short:gap-0 border-3 border-ink bg-pink enabled:hover:bg-[#ff7ab7] enabled:active:translate-y-0.5 disabled:bg-grey disabled:cursor-not-allowed"
          >
            <span className="font-display text-[33px] lg:text-[clamp(26px,2.3vw,33px)] leading-[1.45]">
              {isLoading ? "Generating" : "Generate 3D"}
            </span>
            <span className="text-[17px] leading-6 font-semibold">
              {isLoading ? "Watch step 3" : canGenerate ? "Ctrl + Enter" : "Draw something first"}
            </span>
          </button>
        </div>
      </div>
      <TornEdge paper="yellow" />
    </section>
  );
}
