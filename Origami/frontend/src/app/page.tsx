"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { StudioHeader } from "../components/StudioHeader";
import { StudioNotice } from "../components/StudioNotice";
import { DrawStrip, DrawStripHandle } from "../components/DrawStrip";
import { DescribeStrip } from "../components/DescribeStrip";
import { Viewport3D } from "../components/Viewport3D";
import { GuideDrawer } from "../components/GuideDrawer";
import { PRESETS, PresetItem } from "../components/presets";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const SAVED_EXAMPLES = PRESETS.filter((p) => p.model);
const DEMO = SAVED_EXAMPLES[0];

const QUOTA_MESSAGE = `Today's free 3D runs are used up. Try the ${SAVED_EXAMPLES.map((p) => p.label).join(" or ")} example, or come back tomorrow.`;

interface Generate3DResponse {
  status: string;
  detected_label: string;
  glb_base64?: string;
  model_url?: string;
  inference_time_seconds: number;
  is_preview?: boolean;
}

function base64ToBlobUrl(base64Data: string): string {
  const clean = base64Data.includes(",") ? base64Data.split(",")[1].trim() : base64Data.trim();
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
}

export default function OrigamiStudioPage() {
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [removeBackground, setRemoveBackground] = useState(true);
  const [detectedLabel, setDetectedLabel] = useState<string | null>(null);
  const [inferenceTime, setInferenceTime] = useState<number | null>(null);
  const [isPreview, setIsPreview] = useState(false);
  const [isExample, setIsExample] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const drawRef = useRef<DrawStripHandle>(null);
  const blobUrlRef = useRef<string | null>(null);

  /** Shows a model from an object URL and frees the one it replaces. */
  const showModel = useCallback((url: string) => {
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = url;
    setModelUrl(url);
  }, []);

  /** Shows a preset's saved model. Throws if the file can't be loaded. */
  const showExample = useCallback(
    async (preset: PresetItem) => {
      const res = await fetch(preset.model!);
      if (!res.ok) throw new Error(`Saved model request failed (${res.status})`);
      showModel(URL.createObjectURL(await res.blob()));
      setDetectedLabel(preset.name);
      setInferenceTime(null);
      setIsPreview(false);
      setIsExample(true);
    },
    [showModel]
  );

  // Health check
  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/health`)
      .then((r) => mounted && setBackendOnline(r.ok))
      .catch(() => mounted && setBackendOnline(false));
    return () => {
      mounted = false;
    };
  }, []);

  // Elapsed timer while generating
  useEffect(() => {
    if (!isLoading) return;
    setElapsedSeconds(0);
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isLoading]);

  // Clean up blob url on unmount
  useEffect(() => () => {
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
  }, []);

  // Shared by the Generate button and Ctrl + Enter.
  const handleGenerate3D = useCallback(
    async () => {
      if (isLoading || !hasDrawn) return;
      const imageBase64 = drawRef.current?.toImage();
      if (!imageBase64) return;

      setIsLoading(true);
      setError(null);
      try {
        // An example nobody has changed already has its model
        const presetId = drawRef.current?.presetId();
        const saved = SAVED_EXAMPLES.find((p) => p.id === presetId && p.prompt === prompt.trim());
        if (saved) {
          try {
            await showExample(saved);
            return;
          } catch {
            /* no saved model after all, so make one */
          }
        }

        const res = await fetch(`${API_BASE}/api/generate-3d`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_base64: imageBase64,
            prompt: prompt.trim() || undefined,
            remove_background: removeBackground,
          }),
        });

        if (!res.ok) {
          let detail = `Server error (${res.status})`;
          try {
            const j = await res.json();
            if (j?.detail) detail = /zerogpu/i.test(j.detail) ? QUOTA_MESSAGE : j.detail;
          } catch {
            /* ignore */
          }
          throw new Error(detail);
        }

        const data: Generate3DResponse = await res.json();
        if (!data.glb_base64) throw new Error("The pipeline returned no 3D model data.");

        showModel(base64ToBlobUrl(data.glb_base64));
        setDetectedLabel(data.detected_label || null);
        setInferenceTime(data.inference_time_seconds ?? null);
        setIsPreview(!!data.is_preview);
        setIsExample(false);
        setBackendOnline(true);
      } catch (err: unknown) {
        const isNetwork = err instanceof TypeError;
        setError(
          isNetwork
            ? `Couldn't reach the backend at ${API_BASE}. Is the FastAPI server running?`
            : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
        if (isNetwork) setBackendOnline(false);
      } finally {
        setIsLoading(false);
      }
    },
    [hasDrawn, isLoading, prompt, removeBackground, showExample, showModel]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key !== "Enter" || isGuideOpen) return;
      e.preventDefault();
      handleGenerate3D();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleGenerate3D, isGuideOpen]);

  const handleLoadSample = useCallback(async () => {
    setError(null);
    try {
      await showExample(DEMO);
    } catch {
      setError("Couldn't load the demo model. Check your connection and try again.");
    }
  }, [showExample]);

  const handleModelError = useCallback(() => {
    setModelUrl(null);
    setIsPreview(false);
    setError("Couldn't open that 3D model. The file is missing or damaged.");
  }, []);

  const dismissNotice = () => {
    setError(null);
    setIsPreview(false);
  };

  return (
    <div className="flex flex-col lg:h-dvh lg:overflow-hidden">
      <StudioHeader
        apiBase={API_BASE}
        backendOnline={backendOnline}
        isLoading={isLoading}
        onLoadSample={handleLoadSample}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {error ? (
        <StudioNotice tone="error" onDismiss={dismissNotice}>
          {error}
        </StudioNotice>
      ) : isPreview ? (
        <StudioNotice tone="notice" onDismiss={dismissNotice}>
          GPU queue is busy, displaying preview demo mesh. Real generation will retry when queue clears.
        </StudioNotice>
      ) : null}

      {/* Three torn paper strips: side by side on wide screens, stacked below 1024px */}
      <main className="lg:flex-1 lg:min-h-0 lg:grid lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,546fr)_minmax(290px,361fr)_minmax(0,533fr)]">
        <DrawStrip ref={drawRef} isLoading={isLoading} hasDrawn={hasDrawn} setHasDrawn={setHasDrawn} onPresetPrompt={setPrompt} />
        <DescribeStrip
          prompt={prompt}
          setPrompt={setPrompt}
          removeBackground={removeBackground}
          setRemoveBackground={setRemoveBackground}
          isLoading={isLoading}
          canGenerate={hasDrawn}
          onGenerate={handleGenerate3D}
        />
        <Viewport3D
          modelUrl={modelUrl}
          isLoading={isLoading}
          detectedLabel={detectedLabel}
          isExample={isExample}
          inferenceTime={inferenceTime}
          elapsedSeconds={elapsedSeconds}
          onLoadSample={handleLoadSample}
          onModelError={handleModelError}
        />
      </main>

      <GuideDrawer isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}
