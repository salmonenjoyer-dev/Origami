import React from "react";

/** Step title with a misprinted pink copy 4px behind it. */
export function StepHeading({ children, className = "" }: { children: string; className?: string }) {
  return (
    <h2 className={`relative z-0 w-fit font-display font-normal leading-[1.45] whitespace-nowrap ${className}`}>
      <span aria-hidden="true" className="absolute left-1 top-1 -z-10 text-pink select-none">
        {children}
      </span>
      {children}
    </h2>
  );
}
