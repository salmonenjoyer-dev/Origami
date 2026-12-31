"use client";

import React, { useEffect, useRef, useState } from "react";
import { DescribeStrip } from "./DescribeStrip";
import { DrawStrip, DrawStripHandle } from "./DrawStrip";

interface DrawingCanvasProps {
  onGenerate: (imageSrc: string) => void;
  isLoading: boolean;
  prompt: string;
  setPrompt: (value: string) => void;
  removeBackground: boolean;
  setRemoveBackground: (value: boolean) => void;
  presetRequest?: { id: string; nonce: number } | null;
}

/**
 * Steps 1 and 2 stacked in one box. Only the unused marketing page
 * (site/StudioSection) needs this; the studio places the two strips itself.
 */
export function DrawingCanvas({ onGenerate, presetRequest, ...props }: DrawingCanvasProps) {
  const drawRef = useRef<DrawStripHandle>(null);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (presetRequest) drawRef.current?.loadPreset(presetRequest.id);
  }, [presetRequest]);

  return (
    <div className="h-full overflow-y-auto">
      <DrawStrip
        ref={drawRef}
        isLoading={props.isLoading}
        hasDrawn={hasDrawn}
        setHasDrawn={setHasDrawn}
        onPresetPrompt={props.setPrompt}
      />
      <DescribeStrip
        {...props}
        canGenerate={hasDrawn}
        onGenerate={() => {
          const image = drawRef.current?.toImage();
          if (image) onGenerate(image);
        }}
      />
    </div>
  );
}
