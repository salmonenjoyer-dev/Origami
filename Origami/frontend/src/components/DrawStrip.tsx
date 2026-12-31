"use client";

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PRESETS, PresetItem } from "./presets";
import { Icon, IconName } from "./Icon";
import { StepHeading } from "./StepHeading";
import { TornEdge } from "./TornEdge";

/** What the rest of the studio can ask of the drawing. */
export interface DrawStripHandle {
  /** The current drawing as a PNG data URL, or null before the canvas is ready. */
  toImage: () => string | null;
  loadPreset: (id: string) => void;
  /** The preset on the canvas, or null once the drawing has been changed. */
  presetId: () => string | null;
}

interface DrawStripProps {
  isLoading: boolean;
  hasDrawn: boolean;
  setHasDrawn: (value: boolean) => void;
  /** Called with the preset's prompt when one is loaded. */
  onPresetPrompt: (prompt: string) => void;
}

type ToolType = "pen" | "highlighter" | "eraser";

/** A copy of the canvas, with the CSS size it was drawn at. */
interface Snapshot {
  image: HTMLCanvasElement;
  width: number;
  height: number;
  blank: boolean;
}

const MAX_SNAPSHOTS = 25;
const MIN_BRUSH = 2;
const MAX_BRUSH = 28;

/** Half the space a preset needs around its centre, in its own units. */
const PRESET_HALF_WIDTH = 125;
const PRESET_HALF_HEIGHT = 142;

const PALETTE = [
  { label: "Onyx", value: "#18181b" },
  { label: "Indigo", value: "#6366f1" },
  { label: "Purple", value: "#a855f7" },
  { label: "Sky", value: "#0ea5e9" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Rose", value: "#f43f5e" },
];

const TOOLS: { id: ToolType; label: string; icon: IconName }[] = [
  { id: "pen", label: "Pen", icon: "pen" },
  { id: "highlighter", label: "Shade", icon: "shade" },
  { id: "eraser", label: "Eraser", icon: "eraser" },
];

const getContext = (canvas: HTMLCanvasElement | null) =>
  canvas?.getContext("2d", { willReadFrequently: true }) ?? null;

function isBlank(ctx: CanvasRenderingContext2D): boolean {
  const { data } = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  return new Uint32Array(data.buffer).every((pixel) => pixel === 0xffffffff);
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type === "text");

export const DrawStrip = forwardRef<DrawStripHandle, DrawStripProps>(function DrawStrip(
  { isLoading, hasDrawn, setHasDrawn, onPresetPrompt },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  /** Undo stack. The last entry is always what the canvas shows between strokes. */
  const historyRef = useRef<Snapshot[]>([]);
  const [undoCount, setUndoCount] = useState(0);

  const [tool, setTool] = useState<ToolType>("pen");
  const [color, setColor] = useState(PALETTE[0].value);
  const [brushSize, setBrushSize] = useState(8);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const setHistory = useCallback(
    (next: Snapshot[]) => {
      historyRef.current = next;
      setUndoCount(next.length - 1);
      setHasDrawn(!next[next.length - 1].blank);
    },
    [setHasDrawn]
  );

  const takeSnapshot = useCallback((): Snapshot | null => {
    const canvas = canvasRef.current;
    const ctx = getContext(canvas);
    if (!canvas || !ctx) return null;
    const image = document.createElement("canvas");
    image.width = canvas.width;
    image.height = canvas.height;
    image.getContext("2d")?.drawImage(canvas, 0, 0);
    const dpr = ctx.getTransform().a;
    return { image, width: canvas.width / dpr, height: canvas.height / dpr, blank: isBlank(ctx) };
  }, []);

  const pushSnapshot = useCallback(() => {
    const snapshot = takeSnapshot();
    if (snapshot) setHistory([...historyRef.current.slice(1 - MAX_SNAPSHOTS), snapshot]);
  }, [setHistory, takeSnapshot]);

  /** Paints the canvas white and returns its context and CSS size. */
  const resetToWhite = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = getContext(canvas);
    if (!canvas || !ctx) return null;
    const dpr = ctx.getTransform().a;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    return { ctx, w, h };
  }, []);

  /** Draws a snapshot centred, shrunk only if the canvas is now smaller than it was. */
  const showSnapshot = useCallback(
    (snapshot: Snapshot) => {
      const r = resetToWhite();
      if (!r) return;
      const scale = Math.min(1, r.w / snapshot.width, r.h / snapshot.height);
      const w = snapshot.width * scale;
      const h = snapshot.height * scale;
      r.ctx.drawImage(snapshot.image, Math.round((r.w - w) / 2), Math.round((r.h - h) / 2), w, h);
    },
    [resetToWhite]
  );

  const stopDrawing = useCallback(() => {
    if (!lastPointRef.current) return;
    lastPointRef.current = null;
    const ctx = getContext(canvasRef.current);
    if (ctx) ctx.globalAlpha = 1;
    pushSnapshot();
  }, [pushSnapshot]);

  // Keep the canvas the size of its box. The drawing is always repainted from
  // the last snapshot, so shrinking and growing again loses nothing.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(container.clientWidth * dpr);
      const height = Math.round(container.clientHeight * dpr);
      if (!width || !height || (width === canvas.width && height === canvas.height && historyRef.current.length)) return;

      stopDrawing();
      canvas.width = width;
      canvas.height = height;
      getContext(canvas)?.setTransform(dpr, 0, 0, dpr, 0, 0);

      const current = historyRef.current[historyRef.current.length - 1];
      if (current) {
        showSnapshot(current);
      } else {
        resetToWhite();
        const first = takeSnapshot();
        if (first) setHistory([first]);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [resetToWhite, setHistory, showSnapshot, stopDrawing, takeSnapshot]);

  const handleUndo = useCallback(() => {
    if (historyRef.current.length <= 1 || isLoading) return;
    lastPointRef.current = null;
    const next = historyRef.current.slice(0, -1);
    showSnapshot(next[next.length - 1]);
    setHistory(next);
    setActivePreset(null);
  }, [isLoading, setHistory, showSnapshot]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Text fields keep their own undo.
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== "z" || isTextField(e.target)) return;
      e.preventDefault();
      handleUndo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo]);

  const strokeWidth = tool === "pen" ? brushSize : brushSize * 2.5;

  const applyBrush = (ctx: CanvasRenderingContext2D) => {
    const paint = tool === "eraser" ? "#ffffff" : color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = paint;
    ctx.fillStyle = paint;
    ctx.globalAlpha = tool === "highlighter" ? 0.35 : 1;
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isLoading || !e.isPrimary || e.button !== 0) return;
    const ctx = getContext(canvasRef.current);
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = getPoint(e);
    lastPointRef.current = p;
    applyBrush(ctx);
    ctx.beginPath();
    ctx.arc(p.x, p.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    if (tool !== "eraser") setHasDrawn(true);
    setActivePreset(null);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const last = lastPointRef.current;
    if (!last || !e.isPrimary || isLoading) return;
    const ctx = getContext(canvasRef.current);
    if (!ctx) return;
    const p = getPoint(e);
    applyBrush(ctx);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastPointRef.current = p;
  };

  const handleClear = () => {
    if (isLoading) return;
    resetToWhite();
    const blank = takeSnapshot();
    if (blank) setHistory([blank]);
    setActivePreset(null);
  };

  const loadPreset = useCallback(
    (preset: PresetItem) => {
      if (isLoading) return;
      const r = resetToWhite();
      if (!r) return;
      // Presets are drawn at a fixed size, so scale them to fit this canvas.
      const scale = Math.min(r.w / 2 / PRESET_HALF_WIDTH, r.h / 2 / PRESET_HALF_HEIGHT);
      r.ctx.save();
      r.ctx.scale(scale, scale);
      preset.draw(r.ctx, r.w / scale, r.h / scale);
      r.ctx.restore();
      pushSnapshot();
      setActivePreset(preset.id);
      onPresetPrompt(preset.prompt);
    },
    [isLoading, onPresetPrompt, pushSnapshot, resetToWhite]
  );

  useImperativeHandle(
    ref,
    () => ({
      toImage: () => canvasRef.current?.toDataURL("image/png") ?? null,
      loadPreset: (id) => {
        const preset = PRESETS.find((p) => p.id === id);
        if (preset) loadPreset(preset);
      },
      presetId: () => activePreset,
    }),
    [activePreset, loadPreset]
  );

  const handleImageFile = (file: File) => {
    if (isLoading || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const r = resetToWhite();
      if (!r) return;
      const scale = Math.min((r.w * 0.85) / img.width, (r.h * 0.85) / img.height);
      const nw = img.width * scale;
      const nh = img.height * scale;
      r.ctx.drawImage(img, (r.w - nw) / 2, (r.h - nh) / 2, nw, nh);
      pushSnapshot();
      setActivePreset(null);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageFile(file);
  };

  const action =
    "inline-flex items-center gap-1.5 min-h-11 text-base font-semibold hover:underline underline-offset-4 decoration-2 disabled:text-ink/50 disabled:no-underline disabled:cursor-not-allowed";
  const swatch =
    "group grid place-items-center w-11 h-11 lg:w-7 lg:h-8 xl:w-[37px] xl:h-[37px] disabled:cursor-not-allowed";
  const dot = "relative block w-7 h-7 lg:w-[22px] lg:h-[22px] xl:w-7 xl:h-7 rounded-full overflow-hidden";
  const selected = "ring-4 ring-pink";

  return (
    <section data-strip aria-label="Step 1, draw" className="relative z-20 min-h-0 min-w-0 bg-paper text-ink">
      <div className="strip-scroll lg:h-full lg:overflow-y-auto">
        <div className="flex flex-col lg:min-h-full px-4 sm:px-8 lg:pl-6 lg:pr-5 xl:pl-8 xl:pr-7 pt-[18px] pb-6 lg:pb-8 short:pt-2.5 short:pb-5">
          {/* Heading and actions */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 lg:mb-[11px] short:mb-1">
            <StepHeading className="text-[46px] lg:text-[clamp(32px,3.2vw,46px)]">1 Draw</StepHeading>
            <div className="flex items-center gap-4 lg:gap-3 xl:gap-4 max-lg:py-1">
              <button type="button" className={action} onClick={handleUndo} disabled={undoCount < 1 || isLoading} title="Undo (Ctrl + Z)">
                <Icon name="undo" className="w-[18px] h-[18px] lg:hidden xl:block" />
                Undo
              </button>
              <button type="button" className={action} onClick={() => fileInputRef.current?.click()} disabled={isLoading} title="Upload a sketch or photo">
                <Icon name="upload" className="w-[18px] h-[18px] lg:hidden xl:block" />
                Upload
              </button>
              <button type="button" className={action} onClick={handleClear} disabled={!hasDrawn || isLoading} title="Clear the canvas">
                <Icon name="clear" className="w-[18px] h-[18px] lg:hidden xl:block" />
                Clear
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                aria-label="Upload a sketch or photo"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageFile(file);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {/* Tools, joined to the canvas */}
          <div role="group" aria-label="Drawing tool" className="grid grid-cols-3 shrink-0">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tool === t.id}
                onClick={() => setTool(t.id)}
                className={`h-12 short:h-10 inline-flex items-center justify-center gap-2 text-lg font-semibold focus-visible:relative focus-visible:z-10 ${
                  tool === t.id ? "bg-ink text-paper" : "bg-grey hover:bg-[#dcdce3]"
                }`}
              >
                <Icon name={t.icon} />
                {t.label}
              </button>
            ))}
          </div>

          {/* Canvas */}
          <div
            className="relative h-[clamp(320px,55vh,480px)] lg:h-auto lg:flex-1 lg:min-h-[220px] shrink-0 lg:shrink border-3 border-ink bg-paper"
            onDragOver={(e) => {
              e.preventDefault();
              if (!isLoading) setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDrop}
          >
            <div ref={containerRef} className="absolute inset-0 overflow-hidden">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={hasDrawn ? "Drawing canvas with your sketch" : "Drawing canvas, empty"}
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerCancel={stopDrawing}
                className={`absolute inset-0 w-full h-full block touch-none ${isLoading ? "cursor-not-allowed" : "cursor-crosshair"}`}
              />
            </div>

            {isDraggingOver ? (
              <div className="absolute inset-0 z-10 grid place-content-center justify-items-center gap-1 bg-pink p-4 text-center pointer-events-none">
                <Icon name="download" className="w-10 h-10 mb-1" />
                <span className="font-display text-2xl">Drop your image here</span>
                <span className="text-base font-semibold">PNG, JPG or WebP</span>
              </div>
            ) : !hasDrawn ? (
              <div className="absolute inset-0 grid place-content-center justify-items-center gap-1 p-6 text-center pointer-events-none select-none">
                <p className="text-2xl font-bold">Sketch anything here</p>
                <p className="text-lg max-w-[30ch]">Or drop in an image, or pick a drawing below.</p>
              </div>
            ) : null}
          </div>

          {/* Colours and brush */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 mt-3 short:mt-1.5">
            <div role="group" aria-label="Colour" className={`flex -mx-2 lg:-ml-[3px] lg:mr-0 xl:-ml-[5px] ${tool === "eraser" ? "opacity-40" : ""}`}>
              {PALETTE.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  title={p.label}
                  aria-label={p.label}
                  aria-pressed={color === p.value}
                  disabled={tool === "eraser"}
                  onClick={() => setColor(p.value)}
                  className={swatch}
                >
                  <span style={{ backgroundColor: p.value }} className={`${dot} ${color === p.value ? selected : ""}`} />
                </button>
              ))}
              <label className={`${swatch} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue`} title="Custom colour">
                <span
                  className={`${dot} bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ${
                    PALETTE.some((p) => p.value === color) ? "" : selected
                  }`}
                >
                  <input
                    type="color"
                    value={color}
                    disabled={tool === "eraser"}
                    onChange={(e) => setColor(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Custom colour"
                  />
                </span>
              </label>
            </div>
            <label className="flex items-center gap-2.5 min-w-0 max-lg:min-h-11">
              <span className="sr-only">Brush size</span>
              <input
                type="range"
                min={MIN_BRUSH}
                max={MAX_BRUSH}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                aria-valuetext={`${brushSize} pixels`}
                style={{ "--fill": `${((brushSize - MIN_BRUSH) / (MAX_BRUSH - MIN_BRUSH)) * 100}%` } as React.CSSProperties}
                className="brush-slider w-40 lg:w-[110px] min-w-0 max-lg:!h-11"
              />
              <span className="w-[42px] shrink-0 text-right text-base font-semibold whitespace-nowrap">{brushSize} px</span>
            </label>
          </div>

          {/* Presets */}
          <h3 id="presets-heading" className="mt-6 lg:mt-7 short:mt-1.5 mb-2.5 short:mb-1.5 text-lg leading-6 font-bold">
            Or start from one of these
          </h3>
          <div role="group" aria-labelledby="presets-heading" className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6 gap-1.5 shrink-0">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadPreset(p)}
                disabled={isLoading}
                aria-pressed={activePreset === p.id}
                className={`flex flex-col lg:flex-row xl:flex-col items-center justify-center gap-1 h-[116px] sm:h-[138px] lg:h-[52px] xl:h-[138px] short:h-[46px] xl:short:h-[92px] text-base font-bold disabled:cursor-not-allowed ${
                  activePreset === p.id ? "bg-pink" : "bg-grey enabled:hover:bg-[#dcdce3]"
                }`}
              >
                <svg
                  viewBox="-130 -130 260 260"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="w-[66px] h-[66px] lg:w-9 lg:h-9 xl:w-[66px] xl:h-[66px] short:w-8 short:h-8 xl:short:w-[52px] xl:short:h-[52px]"
                >
                  <path d={p.icon} />
                </svg>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <TornEdge paper="white" />
    </section>
  );
});
