import { beforeEach, describe, expect, it, vi } from "vitest";

const visionMocks = vi.hoisted(() => ({
  detectFace: vi.fn(),
  detectPose: vi.fn(),
}));

vi.mock("@mediapipe/tasks-vision", () => ({
  FaceDetector: {
    createFromOptions: vi.fn(async () => ({ detect: visionMocks.detectFace })),
  },
  FilesetResolver: {
    forVisionTasks: vi.fn(async () => ({})),
  },
  PoseLandmarker: {
    createFromOptions: vi.fn(async () => ({ detect: visionMocks.detectPose })),
  },
}));

import { detectMaidPhoto } from "@/lib/maidPhotoVision";

describe("maid photo AI analysis", () => {
  beforeEach(() => {
    visionMocks.detectFace.mockReturnValue({
      detections: [{
        boundingBox: { originX: 32, originY: 16, width: 64, height: 80 },
        categories: [{ score: 0.9 }],
      }],
    });
    visionMocks.detectPose.mockReturnValue({
      landmarks: [[
        { x: 0.2, y: 0.1 },
        { x: 0.6, y: 0.1 },
        { x: 0.2, y: 0.9 },
        { x: 0.6, y: 0.9 },
        { x: 0.4, y: 0.5 },
        { x: 0.5, y: 0.5 },
      ]],
    });
  });

  it("limits AI analysis to 1280px and maps detected bounds back to original pixels", async () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        drawImage: vi.fn(),
      })),
    } as unknown as HTMLCanvasElement;
    vi.spyOn(document, "createElement").mockReturnValue(canvas);

    const result = await detectMaidPhoto({
      naturalWidth: 4000,
      naturalHeight: 2000,
    } as HTMLImageElement);

    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(640);
    expect(visionMocks.detectFace).toHaveBeenCalledWith(canvas);
    expect(visionMocks.detectPose).toHaveBeenCalledWith(canvas);
    expect(result.face).toEqual({ x: 100, y: 50, width: 200, height: 250 });
    expect(result.person).toMatchObject({ x: 800, y: 200 });
    expect(result.person?.width).toBeCloseTo(1600);
    expect(result.person?.height).toBeCloseTo(1600);
  });
});
