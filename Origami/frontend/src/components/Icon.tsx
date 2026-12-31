import React from "react";

const PATHS = {
  undo: "M3 10h10a5 5 0 015 5v2M3 10l6-6m-6 6l6 6",
  upload: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12",
  clear: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  pen: "M15.2 5.2l3.6 3.6M4 20l4.5-1 10-10a2.5 2.5 0 00-3.5-3.5l-10 10L4 20z",
  shade: "M9 11l-5 5v4h4l5-5M14 6l4 4M12.5 7.5l4 4L20 8l-4-4-3.5 3.5z",
  eraser: "M20 20H9l-5-5a2 2 0 010-2.8l8.2-8.2a2 2 0 012.8 0l5 5a2 2 0 010 2.8L13 19M7 12l6 6",
  check: "M5 13l4 4L19 7",
  wireframe: "M20 16.5v-9L12 3 4 7.5v9l8 4.5 8-4.5zM12 3v9M20 7.5L12 12M20 16.5L12 12M12 21v-9M4 16.5l8-4.5M4 7.5l8 4.5",
  rotate: "M4 4v5h5M20 20v-5h-5M19.9 11a8 8 0 00-15.3-2M4.1 13a8 8 0 0015.3 2",
  fullscreen: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  exitFullscreen: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  camera:
    "M3 9a2 2 0 012-2h2.5l2-3h5l2 3H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM15 13a3 3 0 11-6 0 3 3 0 016 0z",
  download: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M8 12l4 4 4-4M12 16V4",
  close: "M6 18L18 6M6 6l12 12",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "w-5 h-5", strokeWidth = 2.2 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
