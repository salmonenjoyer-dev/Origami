import React from "react";

/** Distance between dots, in px. */
const STEP = 17;
const ROWS = 23;

/**
 * Dark blue dots that grow towards the bottom. Each row is one dashed line:
 * zero-length dashes with round caps draw as circles.
 */
export function Halftone() {
  return (
    <svg aria-hidden="true" height={ROWS * STEP + 29} className="absolute bottom-0 inset-x-0 w-full pointer-events-none">
      {Array.from({ length: ROWS }, (_, row) => (
        <line
          key={row}
          x1={row % 2 ? 0 : STEP / 2}
          x2="100%"
          y1={STEP * (row + 1)}
          y2={STEP * (row + 1)}
          className="stroke-blue-dark"
          strokeWidth={1.6 + row * 0.34}
          strokeLinecap="round"
          strokeDasharray={`0 ${STEP}`}
        />
      ))}
    </svg>
  );
}
