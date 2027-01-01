import { describe, expect, it } from "vitest";
import { canvasToJpegFile, moveCropWithinImage, resizePassportCrop } from "@/lib/maidPhotoCrop";

describe("passport crop resizing", () => {
  const initial = { x: 100, y: 100, width: 160, height: 200 };

  it("resizes from a corner while preserving the passport aspect ratio and opposite anchor", () => {
    const resized = resizePassportCrop(initial, "se", { x: 320, y: 375 }, 500, 600);

    expect(resized).toEqual({ x: 100, y: 100, width: 220, height: 275 });
    expect(resized.width / resized.height).toBeCloseTo(240 / 300);
  });

  it("keeps resized crops inside the image when a handle is dragged beyond its bounds", () => {
    const resized = resizePassportCrop(initial, "nw", { x: -30, y: -20 }, 500, 600);

    expect(resized.x).toBeGreaterThanOrEqual(0);
    expect(resized.y).toBeGreaterThanOrEqual(0);
    expect(resized.x + resized.width).toBeLessThanOrEqual(500);
    expect(resized.y + resized.height).toBeLessThanOrEqual(600);
    expect(resized.width / resized.height).toBeCloseTo(240 / 300);
  });

  it("resizes from an edge without changing the fixed crop ratio", () => {
    const resized = resizePassportCrop(initial, "e", { x: 600, y: 200 }, 500, 600);

    expect(resized.x).toBe(initial.x);
    expect(resized.y + resized.height / 2).toBe(initial.y + initial.height / 2);
    expect(resized.width / resized.height).toBeCloseTo(240 / 300);
  });

  it("encodes the existing crop canvas pixels without resetting the canvas", async () => {
    let encodeCount = 0;
    const canvas: Pick<HTMLCanvasElement, "toBlob"> = {
      toBlob: (callback, type, quality) => {
        encodeCount += 1;
        expect(type).toBe("image/jpeg");
        expect(quality).toBe(0.92);
        callback(new Blob(["cropped pixels"], { type: "image/jpeg" }));
      },
    };

    const file = await canvasToJpegFile(canvas, "maid-passport.jpg");

    expect(encodeCount).toBe(1);
    expect(file.name).toBe("maid-passport.jpg");
    expect(file.type).toBe("image/jpeg");
    expect(file.size).toBeGreaterThan(0);
  });

  it("moves the full-body crop while preserving its size and staying within the image", () => {
    const fullBody = { x: 80, y: 120, width: 240, height: 400 };
    const moved = moveCropWithinImage(fullBody, 60, -80, 500, 600);
    const clamped = moveCropWithinImage(moved, 400, 500, 500, 600);

    expect(moved).toEqual({ x: 140, y: 40, width: 240, height: 400 });
    expect(clamped).toEqual({ x: 260, y: 200, width: 240, height: 400 });
  });
});
