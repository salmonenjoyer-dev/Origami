"use client";

import React, { useEffect, useRef } from "react";
import { Icon } from "./Icon";

interface GuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: "Draw or drop an image.",
    body: <>In strip 1, draw with the pen or shade tool, drop in an image, or start from a ready-made drawing.</>,
  },
  {
    title: "Describe it.",
    body: (
      <>
        In strip 2, type what you drew (e.g. <em>&quot;ceramic coffee mug&quot;</em>) and tick styles like <em>low poly</em>. Tick a style again to remove it.
      </>
    ),
  },
  {
    title: "Generate and fold.",
    body: (
      <>
        Click <strong>Generate 3D</strong> (or press <Key>Ctrl + Enter</Key>). In strip 3, turn your model around, switch on the wireframe, and download the{" "}
        <strong>.GLB</strong> file.
      </>
    ),
  },
];

const SHORTCUTS = [
  ["Generate 3D", "Ctrl + Enter"],
  ["Undo stroke", "Ctrl + Z"],
  ["Turn the model", "Left drag"],
  ["Zoom", "Scroll"],
  ["Pan", "Right drag"],
  ["Exit fullscreen", "Esc"],
];

const FAQ = [
  {
    question: "What file format do I get?",
    answer: "Standard binary .GLB meshes compatible with Blender, Unreal Engine, Unity, Godot, and Three.js.",
  },
  {
    question: "Why did it say the free runs are used up?",
    answer:
      "Origami makes 3D models with free Hugging Face GPU time, which everyone shares and which resets each day. The Swan example and the demo model are ready-made, so they always work.",
  },
];

function Key({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-block border-2 border-ink bg-paper px-2 font-sans text-base font-bold whitespace-nowrap">{children}</kbd>;
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 font-display font-normal text-xl">{children}</h3>;
}

export function GuideDrawer({ isOpen, onClose }: GuideDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // A native modal dialog traps focus, closes on Escape and hands focus back.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // The dialog's own box is fully covered, so a click on it is a click on the backdrop.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="guide-title"
      className="guide-dialog m-0 ml-auto h-dvh max-h-none w-full max-w-[480px] p-0 bg-paper text-ink sm:border-l-3 border-ink"
    >
      <div className="flex h-full flex-col">
        <div className="shrink-0 flex items-center justify-between gap-4 px-6 py-3 bg-yellow border-b-3 border-ink">
          <h2 id="guide-title" className="font-display font-normal text-[26px] leading-tight">
            Origami guide
          </h2>
          <button type="button" onClick={onClose} aria-label="Close guide" className="grid place-items-center w-11 h-11 shrink-0 hover:bg-ink hover:text-yellow">
            <Icon name="close" className="w-6 h-6" strokeWidth={3} />
          </button>
        </div>

        <div className="strip-scroll flex-1 overflow-y-auto p-6 space-y-8 text-[17px] leading-relaxed">
          <section>
            <Heading>Quick start</Heading>
            <ol className="space-y-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span aria-hidden="true" className="grid place-items-center w-9 h-9 shrink-0 bg-pink font-display text-lg">
                    {i + 1}
                  </span>
                  <p>
                    <strong>{step.title}</strong> {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <Heading>Shortcuts</Heading>
            <dl className="border-t-2 border-ink">
              {SHORTCUTS.map(([name, keys]) => (
                <div key={name} className="flex items-center justify-between gap-3 py-2 border-b-2 border-ink">
                  <dt>{name}</dt>
                  <dd>
                    <Key>{keys}</Key>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <Heading>Tips for the best 3D results</Heading>
            <ul className="space-y-2 list-disc pl-5 marker:text-pink">
              <li>Draw clear, closed outlines with good contrast.</li>
              <li>Focus on a single central object rather than a full landscape.</li>
              <li>
                Keep <strong>Remove background</strong> on if your uploaded photo has a messy background.
              </li>
              <li>
                Include descriptive prompts like <em>&quot;wooden chair, isometric&quot;</em> to guide geometry.
              </li>
            </ul>
          </section>

          <section>
            <Heading>Frequently asked questions</Heading>
            <div className="space-y-4">
              {FAQ.map((item) => (
                <div key={item.question} className="bg-grey p-4">
                  <p className="font-bold">{item.question}</p>
                  <p>{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="shrink-0 flex items-center justify-between gap-4 px-6 py-3 border-t-3 border-ink text-base">
          <span>Origami Studio 2.0</span>
          <button type="button" onClick={onClose} className="h-11 px-5 bg-ink text-paper font-bold hover:bg-pink hover:text-ink">
            Got it
          </button>
        </div>
      </div>
    </dialog>
  );
}
