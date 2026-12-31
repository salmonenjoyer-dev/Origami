"use client";

import React, { useEffect, useState, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { ModelViewerProps, LightingMode } from "./ModelViewer";
import { Halftone } from "./Halftone";
import { Icon, IconName } from "./Icon";
import { StepHeading } from "./StepHeading";

// Dynamically import ModelViewer with SSR disabled to prevent hydration mismatch
const DynamicModelViewer = dynamic<ModelViewerProps>(() => import("./ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full grid place-items-center text-lg font-semibold">Starting 3D viewport…</div>
  ),
});

interface Viewport3DProps {
  modelUrl: string | null;
  isLoading: boolean;
  detectedLabel: string | null;
  inferenceTime: number | null;
  elapsedSeconds: number;
  /** The model was made earlier, not from this visit's drawing. */
  isExample?: boolean;
  onLoadSample?: () => void;
  /** Called when the model file cannot be loaded or read. */
  onModelError?: () => void;
}

const STAGES = [
  { label: "Understanding your sketch", sub: "Shading the outline", until: 4 },
  { label: "Isolating the subject", sub: "Background segmentation", until: 9 },
  { label: "Building the 3D mesh", sub: "3D reconstruction", until: Infinity },
];

const LIGHTS: { id: LightingMode; label: string }[] = [
  { id: "studio", label: "Studio" },
  { id: "contrast", label: "Contrast" },
  { id: "rim", label: "Rim" },
  { id: "clay", label: "Clay" },
];

const CAMERAS = [
  { id: "iso", label: "Iso" },
  { id: "front", label: "Front" },
  { id: "top", label: "Top" },
] as const;

type CameraPreset = (typeof CAMERAS)[number]["id"];

/** The progress bar assumes a run takes about this long, and waits at 95%. */
const EXPECTED_SECONDS = 40;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const tab = (active: boolean) =>
  `h-11 grid place-items-center text-base xl:text-[17px] font-semibold focus-visible:relative focus-visible:z-10 ${
    active ? "bg-paper text-ink" : "text-paper hover:bg-ink/30"
  }`;

function ToolButton({ icon, label, pressed, onClick }: { icon: IconName; label: string; pressed?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`${tab(!!pressed)} w-11 xl:w-[50px]`}
    >
      <Icon name={icon} className="w-[22px] h-[22px]" />
    </button>
  );
}

function Progress({ elapsedSeconds }: { elapsedSeconds: number }) {
  const activeStage = STAGES.findIndex((s) => elapsedSeconds < s.until);
  const percent = Math.min(95, (elapsedSeconds / EXPECTED_SECONDS) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-display text-[28px] short:text-2xl leading-[1.3]">Generating</h3>
        <span className="text-xl font-bold tabular-nums">{elapsedSeconds} seconds</span>
      </div>
      <p role="status" className="sr-only">
        {STAGES[activeStage].label}
      </p>
      <ol className="mt-2 mb-4 short:my-2 space-y-2 short:space-y-1">
        {STAGES.map((s, i) => {
          const done = i < activeStage;
          const active = i === activeStage;
          return (
            <li key={s.label} aria-current={active ? "step" : undefined} className="flex items-center gap-3">
              <span
                className={`grid place-items-center w-[22px] h-[22px] shrink-0 border-[2.5px] ${
                  done ? "bg-yellow border-yellow text-ink" : active ? "bg-pink border-paper motion-safe:animate-pulse" : "border-paper"
                }`}
              >
                {done && <Icon name="check" className="w-[18px] h-[18px]" strokeWidth={3.4} />}
              </span>
              <p className="text-lg leading-6 font-semibold">
                {s.label}
                <span className="block sm:inline text-base font-medium sm:before:content-['_·_']">{s.sub}</span>
              </p>
            </li>
          );
        })}
      </ol>
      <div
        role="progressbar"
        aria-label="Generating your model"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-5 border-3 border-paper bg-blue"
      >
        <div className="h-full bg-yellow motion-safe:transition-[width] motion-safe:duration-1000" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function Viewport3D({
  modelUrl,
  isLoading,
  detectedLabel,
  inferenceTime,
  elapsedSeconds,
  isExample,
  onLoadSample,
  onModelError,
}: Viewport3DProps) {
  const [wireframe, setWireframe] = useState(false);
  const reducedMotion = useReducedMotion();
  /** Null until the user picks: then it follows the reduced motion setting. */
  const [autoRotateChoice, setAutoRotateChoice] = useState<boolean | null>(null);
  const autoRotate = autoRotateChoice ?? !reducedMotion;
  const [lightingMode, setLightingMode] = useState<LightingMode>("studio");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("iso");
  const [cameraNonce, setCameraNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const captureRef = useRef<(() => string | null) | null>(null);

  const download = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownload = () => {
    if (!modelUrl) return;
    download(modelUrl, detectedLabel ? `origami-${slug(detectedLabel)}.glb` : "origami-model.glb");
  };

  const handleSnapshot = () => {
    const dataUrl = captureRef.current?.();
    if (dataUrl) download(dataUrl, detectedLabel ? `origami-render-${slug(detectedLabel)}.png` : "origami-render.png");
  };

  const snap = (p: CameraPreset) => {
    setCameraPreset(p);
    setCameraNonce((n) => n + 1);
  };

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  return (
    <section
      data-strip
      data-fullscreen={isFullscreen}
      aria-label="Step 3, fold"
      className={`min-h-0 min-w-0 bg-blue text-paper [--ring:var(--yellow)] ${isFullscreen ? "fixed inset-0 z-[60]" : "relative z-0"}`}
    >
      <Halftone />
      <div className={`strip-scroll relative ${isFullscreen ? "h-full overflow-y-auto" : "lg:h-full lg:overflow-y-auto"}`}>
        <div
          className={`flex flex-col px-4 sm:px-8 pt-10 lg:pt-[18px] pb-8 short:pt-2.5 short:pb-5 ${
            isFullscreen ? "min-h-full" : "lg:min-h-full lg:pl-[45px] lg:pr-6 xl:pr-8"
          }`}
        >
          <StepHeading className="mb-2 lg:mb-[11px] short:mb-1 text-[46px] lg:text-[clamp(32px,3.2vw,46px)]">3 Fold</StepHeading>

          <div role="group" aria-label="Lighting" className="grid grid-cols-4 shrink-0 bg-blue-dark">
            {LIGHTS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={lightingMode === l.id}
                onClick={() => setLightingMode(l.id)}
                className={tab(lightingMode === l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="flex justify-between gap-2 mt-2 shrink-0">
            <div role="group" aria-label="Camera" className="grid grid-cols-3 flex-1 max-w-[270px] bg-blue-dark">
              {CAMERAS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={cameraPreset === c.id}
                  onClick={() => snap(c.id)}
                  className={tab(cameraPreset === c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div role="group" aria-label="View" className="flex bg-blue-dark">
              <ToolButton icon="wireframe" label="Wireframe" pressed={wireframe} onClick={() => setWireframe((v) => !v)} />
              <ToolButton icon="rotate" label="Auto-rotate" pressed={autoRotate} onClick={() => setAutoRotateChoice(!autoRotate)} />
              <ToolButton
                icon={isFullscreen ? "exitFullscreen" : "fullscreen"}
                label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                onClick={() => setIsFullscreen((v) => !v)}
              />
            </div>
          </div>

          <div className={`relative -mx-2 ${isFullscreen ? "flex-1 min-h-[200px]" : "h-[360px] lg:h-auto lg:flex-1 lg:min-h-[160px]"}`}>
            <div className="absolute inset-0">
              <DynamicModelViewer
                modelUrl={modelUrl}
                isLoading={isLoading}
                wireframe={wireframe}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                lightingMode={lightingMode}
                cameraPreset={cameraPreset}
                cameraNonce={cameraNonce}
                onCaptureRef={captureRef}
                onModelError={onModelError}
              />
            </div>
          </div>

          <div className="shrink-0">
            {isLoading ? (
              <Progress elapsedSeconds={elapsedSeconds} />
            ) : modelUrl ? (
              <>
                <h3 className="font-display text-[28px] xl:text-[32px] short:text-2xl leading-[1.3] break-words line-clamp-2">
                  {detectedLabel || "Your model"}
                </h3>
                <p className="text-[19px] leading-6 font-semibold">
                  {isExample ? "Ready-made example" : inferenceTime != null ? `Ready in ${inferenceTime.toFixed(1)} seconds` : "Ready"}
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display text-[28px] xl:text-[32px] short:text-2xl leading-[1.3]">No model yet</h3>
                <p className="text-lg leading-6 font-semibold">
                  Your model will appear here. Drag to turn it, scroll to zoom.{" "}
                  {onLoadSample && (
                    <button type="button" onClick={onLoadSample} className="underline underline-offset-4 decoration-2 max-lg:min-h-11">
                      Try the demo model
                    </button>
                  )}
                </p>
              </>
            )}
          </div>

          <div className="flex gap-2.5 mt-6 short:mt-3 shrink-0">
            <button
              type="button"
              onClick={handleSnapshot}
              disabled={isLoading}
              title="Save a PNG of the 3D view"
              className="h-[72px] short:h-14 w-[104px] xl:w-[130px] shrink-0 inline-flex items-center justify-center gap-2.5 border-3 border-paper bg-blue text-xl font-bold enabled:hover:bg-blue-dark disabled:border-paper/60 disabled:text-paper/80 disabled:cursor-not-allowed"
            >
              <Icon name="camera" className="w-[22px] h-[22px]" />
              PNG
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!modelUrl || isLoading}
              className="h-[72px] short:h-14 min-w-0 flex-1 inline-flex items-center justify-center gap-3 bg-yellow text-ink font-display text-lg xl:text-[22px] whitespace-nowrap enabled:hover:bg-[#fff0a0] disabled:bg-blue-dark disabled:text-paper/80 disabled:cursor-not-allowed"
            >
              <Icon name="download" className="w-6 h-6 max-[400px]:hidden lg:hidden xl:block" strokeWidth={2.6} />
              Download .GLB
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
