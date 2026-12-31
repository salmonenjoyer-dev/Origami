import React from "react";

/**
 * Torn paper edges, traced from the Figma frame and hard-coded so the server
 * and the browser draw the same thing. Each point is
 * [distance along the edge, paper depth, rim depth].
 */
const LENGTH = 836;
const DEPTH = 26;

type EdgePoint = readonly [along: number, paper: number, rim: number];

const EDGES = {
  white: {
    paper: "fill-paper",
    rim: "fill-[#d9d9de]",
    points: [
      [0, 0.0, 7.4], [13.7, 5.0, 13.2], [21.4, 13.8, 21.7], [34.5, 8.3, 14.7], [48.5, 7.6, 11.3],
      [59.7, 3.5, 9.0], [77.4, 2.2, 11.1], [90.2, 9.4, 16.3], [109.6, 6.1, 13.6], [117.8, 3.5, 10.4],
      [135.9, 9.5, 14.2], [151.2, 7.7, 12.8], [161.7, 4.9, 13.7], [180.6, 0.2, 6.9], [190.5, 9.2, 15.7],
      [208.2, 0.2, 6.2], [221, 14.2, 20.2], [235.8, 1.6, 8.7], [252, 15.3, 20.1], [263.8, 14.4, 19.8],
      [271.1, 11.5, 19.2], [290.2, 15.2, 18.7], [301.5, 2.7, 8.5], [320.5, 15.2, 21.9], [338.5, 16.0, 23.4],
      [357.5, 6.9, 13.3], [368.3, 9.8, 17.5], [375.7, 15.2, 20.3], [395.1, 5.6, 11.4], [415.2, 0.0, 8.7],
      [432.2, 15.2, 19.0], [447.5, 10.9, 14.6], [462.1, 13.6, 19.5], [475.6, 14.8, 20.8], [497.6, 6.8, 14.7],
      [516.8, 8.1, 13.6], [527.2, 0.8, 6.6], [534.9, 13.2, 20.4], [543.6, 5.6, 13.0], [558.8, 6.0, 14.1],
      [572.9, 1.7, 5.1], [585.6, 2.8, 7.7], [601.2, 8.8, 17.3], [622.1, 1.6, 6.0], [643.8, 15.9, 20.5],
      [662.4, 9.0, 12.5], [674.9, 13.8, 21.9], [691.6, 8.0, 11.4], [703.2, 8.5, 16.3], [714, 15.4, 20.7],
      [729.6, 14.6, 20.2], [738.8, 2.5, 9.5], [760.2, 11.1, 14.1], [771.5, 13.2, 21.8], [784, 14.1, 19.4],
      [798.2, 8.1, 11.5], [808.7, 1.6, 6.7], [827.7, 14.0, 20.2], [836, 8.0, 11.4],
    ] as EdgePoint[],
  },
  yellow: {
    paper: "fill-yellow",
    rim: "fill-paper",
    points: [
      [0, 13.1, 22.0], [12.1, 14.8, 21.0], [25.6, 1.0, 9.7], [32.9, 1.5, 9.8], [48.3, 5.7, 11.0],
      [67.4, 6.1, 14.5], [84, 16.8, 22.7], [98.4, 13.1, 20.1], [108, 11.5, 18.6], [122.4, 4.9, 12.9],
      [133.4, 9.0, 12.8], [149.7, 8.3, 16.6], [161.2, 8.9, 12.0], [175.9, 2.9, 7.8], [192.3, 14.1, 23.0],
      [206.8, 10.0, 17.1], [217, 13.4, 22.0], [229.6, 2.7, 10.3], [245.2, 7.2, 10.2], [255.1, 9.2, 12.2],
      [276, 7.3, 13.3], [285.4, 14.4, 17.4], [304.9, 12.6, 18.7], [315.5, 5.5, 12.1], [326.1, 6.0, 12.0],
      [346.8, 12.1, 18.0], [362.3, 7.8, 12.3], [377, 8.1, 12.3], [395.1, 1.2, 9.0], [413.9, 13.5, 17.2],
      [421.2, 13.5, 16.8], [435.4, 10.8, 19.2], [442.6, 14.5, 19.9], [464.2, 15.4, 23.9], [474.9, 3.7, 8.8],
      [487.4, 8.6, 13.7], [509.4, 13.0, 21.4], [523.5, 3.9, 8.6], [538.9, 10.7, 16.5], [560.8, 6.0, 11.6],
      [569.1, 8.4, 13.2], [590.5, 14.3, 23.1], [598.6, 10.3, 16.9], [616.5, 14.7, 18.5], [630.9, 6.8, 13.1],
      [640.7, 15.6, 22.3], [657.5, 3.2, 10.1], [672.9, 6.5, 10.1], [689.5, 14.4, 18.2], [696.9, 10.0, 13.7],
      [717, 13.9, 17.6], [735.6, 3.5, 11.4], [745.7, 12.9, 20.0], [764.3, 2.5, 5.6], [782.1, 14.6, 20.6],
      [794.8, 6.5, 11.8], [809.3, 4.1, 10.8], [817.6, 9.4, 18.1], [836, 9.0, 12.7],
    ] as EdgePoint[],
  },
};

/* Both paths start 1px inside the strip so no seam shows at the join. */
const vertical = (points: EdgePoint[], depth: 1 | 2) =>
  `M-1 0L${points.map((p) => `${p[depth]} ${p[0]}`).join("L")}L-1 ${LENGTH}Z`;
const horizontal = (points: EdgePoint[], depth: 1 | 2) =>
  `M0 -1L${points.map((p) => `${p[0]} ${p[depth]}`).join("L")}L${LENGTH} -1Z`;

const PATHS = {
  white: {
    side: [vertical(EDGES.white.points, 2), vertical(EDGES.white.points, 1)],
    bottom: [horizontal(EDGES.white.points, 2), horizontal(EDGES.white.points, 1)],
  },
  yellow: {
    side: [vertical(EDGES.yellow.points, 2), vertical(EDGES.yellow.points, 1)],
    bottom: [horizontal(EDGES.yellow.points, 2), horizontal(EDGES.yellow.points, 1)],
  },
};

/** Hangs off the right edge of a strip on wide screens, and off its bottom edge when stacked. */
export function TornEdge({ paper }: { paper: keyof typeof EDGES }) {
  const { side, bottom } = PATHS[paper];
  const colours = EDGES[paper];
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${DEPTH} ${LENGTH}`}
        preserveAspectRatio="none"
        className="hidden lg:block absolute left-full top-0 h-full w-[26px] overflow-visible pointer-events-none"
      >
        <path d={side[0]} className={colours.rim} />
        <path d={side[1]} className={colours.paper} />
      </svg>
      <div aria-hidden="true" className="lg:hidden absolute top-full inset-x-0 h-[27px] -mt-px overflow-hidden pointer-events-none">
        <svg viewBox={`0 -1 ${LENGTH} ${DEPTH + 1}`} preserveAspectRatio="none" className="block h-full w-full min-w-[836px]">
          <path d={bottom[0]} className={colours.rim} />
          <path d={bottom[1]} className={colours.paper} />
        </svg>
      </div>
    </>
  );
}
