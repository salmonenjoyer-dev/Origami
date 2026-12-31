export interface PresetItem {
  id: string;
  name: string;
  /** Short name for the studio tile. */
  label: string;
  emoji: string;
  /** Line icon: the shapes from `draw`, with the drawing's centre at 0,0. */
  icon: string;
  prompt: string;
  /** A 3D model made earlier from this drawing and prompt, so showing it uses no GPU time. */
  model?: string;
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
}

export const PRESETS: PresetItem[] = [
  {
    id: "mug",
    name: "Coffee Mug",
    label: "Mug",
    emoji: "☕",
    icon: "M-70-60H50V40a30 30 0 0 1-30 30h-60a30 30 0 0 1-30-30ZM55-38a38 38 0 0 1 0 76M-30-80c-10-20 10-30 0-50M10-80c-10-20 10-30 0-50",
    prompt: "a ceramic coffee mug with handle",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#18181b";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Mug body
      ctx.beginPath();
      ctx.roundRect(cx - 70, cy - 60, 120, 130, [10, 10, 30, 30]);
      ctx.stroke();

      // Handle
      ctx.beginPath();
      ctx.arc(cx + 50, cy, 38, -Math.PI / 2.2, Math.PI / 2.2, false);
      ctx.stroke();

      // Steam lines
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#6366f1";
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy - 80);
      ctx.bezierCurveTo(cx - 40, cy - 100, cx - 20, cy - 110, cx - 30, cy - 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 10, cy - 80);
      ctx.bezierCurveTo(cx, cy - 100, cx + 20, cy - 110, cx + 10, cy - 130);
      ctx.stroke();
    },
  },
  {
    id: "chair",
    name: "Modern Chair",
    label: "Chair",
    emoji: "🪑",
    icon: "M-60-100H60V-10H-60ZM-75-10H75V14H-75ZM-60 14-70 100M60 14 70 100M-30 14-35 85M30 14 35 85",
    prompt: "a minimalist modern wooden armchair",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Chair backrest
      ctx.beginPath();
      ctx.roundRect(cx - 60, cy - 100, 120, 90, 12);
      ctx.stroke();

      // Chair seat
      ctx.beginPath();
      ctx.roundRect(cx - 75, cy - 10, 150, 24, 6);
      ctx.stroke();

      // Legs
      ctx.beginPath();
      ctx.moveTo(cx - 60, cy + 14);
      ctx.lineTo(cx - 70, cy + 100);
      ctx.moveTo(cx + 60, cy + 14);
      ctx.lineTo(cx + 70, cy + 100);
      ctx.moveTo(cx - 30, cy + 14);
      ctx.lineTo(cx - 35, cy + 85);
      ctx.moveTo(cx + 30, cy + 14);
      ctx.lineTo(cx + 35, cy + 85);
      ctx.stroke();
    },
  },
  {
    id: "swan",
    name: "Origami Swan",
    label: "Swan",
    emoji: "🦢",
    icon: "M-90 40-20 50 80 30 40-20H-40ZM-40-20-80-90-110-80-65-10M-20 50 0-80 40-20M0-80 70-40",
    prompt: "an origami folded paper swan geometric low poly",
    model: "/samples/swan.glb",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#4f46e5";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Origami facets
      ctx.beginPath();
      ctx.moveTo(cx - 90, cy + 40);
      ctx.lineTo(cx - 20, cy + 50);
      ctx.lineTo(cx + 80, cy + 30);
      ctx.lineTo(cx + 40, cy - 20);
      ctx.lineTo(cx - 40, cy - 20);
      ctx.closePath();
      ctx.stroke();

      // Neck and Head
      ctx.beginPath();
      ctx.moveTo(cx - 40, cy - 20);
      ctx.lineTo(cx - 80, cy - 90);
      ctx.lineTo(cx - 110, cy - 80);
      ctx.lineTo(cx - 65, cy - 10);
      ctx.stroke();

      // Wings fold
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + 50);
      ctx.lineTo(cx, cy - 80);
      ctx.lineTo(cx + 40, cy - 20);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - 80);
      ctx.lineTo(cx + 70, cy - 40);
      ctx.stroke();
    },
  },
  {
    id: "rocket",
    name: "Space Rocket",
    label: "Rocket",
    emoji: "🚀",
    icon: "M0-110Q50-30 45 60H-45Q-50-30 0-110ZM-20-20a20 20 0 1 0 40 0a20 20 0 1 0-40 0M-45 20-85 70-45 60M45 20 85 70 45 60M-25 65 0 105 25 65",
    prompt: "a retro space rocket with fins",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Rocket body
      ctx.beginPath();
      ctx.moveTo(cx, cy - 110);
      ctx.quadraticCurveTo(cx + 50, cy - 30, cx + 45, cy + 60);
      ctx.lineTo(cx - 45, cy + 60);
      ctx.quadraticCurveTo(cx - 50, cy - 30, cx, cy - 110);
      ctx.stroke();

      // Porthole
      ctx.beginPath();
      ctx.arc(cx, cy - 20, 20, 0, Math.PI * 2);
      ctx.stroke();

      // Left Fin
      ctx.beginPath();
      ctx.moveTo(cx - 45, cy + 20);
      ctx.lineTo(cx - 85, cy + 70);
      ctx.lineTo(cx - 45, cy + 60);
      ctx.stroke();

      // Right Fin
      ctx.beginPath();
      ctx.moveTo(cx + 45, cy + 20);
      ctx.lineTo(cx + 85, cy + 70);
      ctx.lineTo(cx + 45, cy + 60);
      ctx.stroke();

      // Thruster flame
      ctx.strokeStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy + 65);
      ctx.lineTo(cx, cy + 105);
      ctx.lineTo(cx + 25, cy + 65);
      ctx.stroke();
    },
  },
  {
    id: "crown",
    name: "Royal Crown",
    label: "Crown",
    emoji: "👑",
    icon: "M-80-30-50 10 0-50 50 10 80-30 70 50H-70Z",
    prompt: "a golden imperial crown with jewels",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Crown points
      ctx.beginPath();
      ctx.moveTo(cx - 80, cy - 30);
      ctx.lineTo(cx - 50, cy + 10);
      ctx.lineTo(cx, cy - 50);
      ctx.lineTo(cx + 50, cy + 10);
      ctx.lineTo(cx + 80, cy - 30);
      ctx.lineTo(cx + 70, cy + 50);
      ctx.lineTo(cx - 70, cy + 50);
      ctx.closePath();
      ctx.stroke();

      // Jewels
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(cx, cy - 50, 7, 0, Math.PI * 2);
      ctx.arc(cx - 80, cy - 30, 6, 0, Math.PI * 2);
      ctx.arc(cx + 80, cy - 30, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: "sword",
    name: "Hero Sword",
    label: "Sword",
    emoji: "⚔️",
    icon: "M0-120 22-90 18 20H-18L-22-90ZM0-95V10M-55 25H55M0 28V75M-8 82a8 8 0 1 0 16 0a8 8 0 1 0-16 0",
    prompt: "a fantasy knight sword blade and hilt",
    draw: (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Blade
      ctx.beginPath();
      ctx.moveTo(cx, cy - 120);
      ctx.lineTo(cx + 22, cy - 90);
      ctx.lineTo(cx + 18, cy + 20);
      ctx.lineTo(cx - 18, cy + 20);
      ctx.lineTo(cx - 22, cy - 90);
      ctx.closePath();
      ctx.stroke();

      // Center fuller line
      ctx.beginPath();
      ctx.moveTo(cx, cy - 95);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();

      // Guard
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 55, cy + 25);
      ctx.lineTo(cx + 55, cy + 25);
      ctx.stroke();

      // Handle & Pommel
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 28);
      ctx.lineTo(cx, cy + 75);
      ctx.stroke();

      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(cx, cy + 82, 8, 0, Math.PI * 2);
      ctx.fill();
    },
  },
];

export const STYLE_CHIPS = [
  "low poly",
  "stylized 3d",
  "photorealistic",
  "clay sculpture",
  "cyberpunk",
  "matte finish",
];

const stylePattern = (style: string) => new RegExp(`(?:\\s*,)?\\s*\\b${style}\\b`, "gi");

/** True when the prompt already asks for this style. */
export const hasStyle = (prompt: string, style: string) => stylePattern(style).test(prompt);

/** Adds the style to the end of the prompt, or removes it (and its comma) if it is there. */
export function toggleStyle(prompt: string, style: string): string {
  if (hasStyle(prompt, style)) {
    return prompt.replace(stylePattern(style), "").replace(/^[\s,]+/, "").trimEnd();
  }
  const base = prompt.trim().replace(/,$/, "");
  return base ? `${base}, ${style}` : style;
}
