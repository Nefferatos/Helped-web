import { LineCapStyle, lineTo, moveTo, rgb, setLineCap, setLineWidth, setStrokingColor, stroke } from "pdf-lib";

const strokes: Record<string, number[]> = {
  "Employer Citizen": [-8, 7, -3, 12, 18, -9],
  Additional: [0, 8, 4, 14, 23, -3],
  HDB: [-4, 8, 1, 12, 17, -2],
  Overseas: [-7, 13, -2, 17, 11, 1],
  Indian: [-1, 7, 4, 15, 17, -7],
  "Other visit": [0, 15, 6, 22, 19, -2],
  Married: [-1, 10, 4, 16, 15, -3],
  Buddhist: [-5, 11, 0, 14, 16, -6],
  Secondary: [-1, 6, 5, 12, 16, -8],
  Declaration: [-5, 11, 0, 16, 21, -5],
  "Strike monthly": [-26, 7, 0, 7, 37, 7],
  "Measles no": [0, 7, 4, 14, 16, -7],
};
export function ink(f: { x: number; y: number; name: string }) {
  const [a, b, c, d, e, g] = strokes[f.name] ?? [-2, 8, 3, 14, 18, -5];
  const x = Math.min(a, c, e) - 2,
    y = Math.min(b, d, g) - 2;
  return {
    x: f.x + x,
    y: f.y + y,
    w: Math.max(a, c, e) - x + 2,
    h: Math.max(b, d, g) - y + 2,
    points: [
      [a - x, b - y],
      [c - x, d - y],
      [e - x, g - y],
    ],
  };
}

// WP ink coordinates are measured at 1.5x. Center the same 12-unit tick
// on the supporting template's printed checkbox, independent of zoom.
export function supportingInk(f: { x: number; y: number; w: number; h: number }) {
  const mark = ink({ name: "", x: (f.x + f.w / 2) * 1.5 - 6, y: (f.y + f.h / 2) * 1.5 - 6 });
  return {
    x: mark.x / 1.5,
    y: mark.y / 1.5,
    w: mark.w / 1.5,
    h: mark.h / 1.5,
    points: mark.points.map(([x, y]) => [x / 1.5, y / 1.5]),
  };
}

export const strokeWidth = 1.85;
export function tickAppearance(mark: ReturnType<typeof ink>, scale = 1) {
  const [[a, b], [c, d], [e, f]] = mark.points;
  return {
    off: [],
    on: [
      setStrokingColor(rgb(0.15, 0.18, 0.38)),
      setLineWidth(strokeWidth),
      setLineCap(LineCapStyle.Round),
      moveTo(a / scale, (mark.h - b) / scale),
      lineTo(c / scale, (mark.h - d) / scale),
      lineTo(e / scale, (mark.h - f) / scale),
      stroke(),
    ],
  };
}
