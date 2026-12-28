import { strokeWidth, type ink } from "@/lib/formInk";
export function FormTick({
  mark,
  zoom = 1,
  units = 1,
}: {
  mark: ReturnType<typeof ink>;
  zoom?: number;
  units?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: mark.x * zoom, top: mark.y * zoom }}
      viewBox={`0 0 ${mark.w} ${mark.h}`}
      width={mark.w * zoom}
      height={mark.h * zoom}
    >
      <polyline
        points={mark.points.map((p) => p.join(",")).join(" ")}
        stroke="#262e61"
        strokeWidth={strokeWidth * units}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
