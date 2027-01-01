import { FaceDetector, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { CropRect } from "@/lib/maidPhotoCrop";

type VisionTasks = { faceDetector: FaceDetector; poseLandmarker: PoseLandmarker };
type PersonVision = { face: CropRect | null; person: CropRect | null };

const VISION_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const FACE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const POSE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const MAX_ANALYSIS_DIMENSION = 1280;

let visionTasksPromise: Promise<VisionTasks> | null = null;

const getVisionTasks = () => {
  if (!visionTasksPromise) {
    visionTasksPromise = FilesetResolver.forVisionTasks(VISION_WASM_URL).then(async (fileset) => {
      const [faceDetector, poseLandmarker] = await Promise.all([
        FaceDetector.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          minDetectionConfidence: 0.35,
        }),
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          numPoses: 1,
          minPoseDetectionConfidence: 0.35,
          minPosePresenceConfidence: 0.35,
        }),
      ]);
      return { faceDetector, poseLandmarker };
    }).catch((error: unknown) => {
      visionTasksPromise = null;
      throw error;
    });
  }
  return visionTasksPromise;
};

export const preloadMaidPhotoVision = async () => {
  await getVisionTasks();
};

const getPersonBounds = (landmarks: Array<{ x: number; y: number; visibility?: number }>): CropRect | null => {
  const visible = landmarks.filter((point) => (point.visibility ?? 1) >= 0.2 && Number.isFinite(point.x) && Number.isFinite(point.y));
  if (visible.length < 6) return null;
  const xValues = visible.map((point) => Math.min(1, Math.max(0, point.x)));
  const yValues = visible.map((point) => Math.min(1, Math.max(0, point.y)));
  const left = Math.min(...xValues);
  const top = Math.min(...yValues);
  const right = Math.max(...xValues);
  const bottom = Math.max(...yValues);
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
};

export const detectMaidPhoto = async (image: HTMLImageElement): Promise<PersonVision> => {
  const scale = Math.min(
    1,
    MAX_ANALYSIS_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const analysisCanvas = document.createElement("canvas");
  analysisCanvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  analysisCanvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = analysisCanvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image for AI detection");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "medium";
  context.drawImage(image, 0, 0, analysisCanvas.width, analysisCanvas.height);

  const tasks = await getVisionTasks();
  const faceDetection = tasks.faceDetector.detect(analysisCanvas).detections
    .filter((detection) => (detection.boundingBox?.width ?? 0) > 0 && (detection.boundingBox?.height ?? 0) > 0)
    .sort((a, b) => (b.categories[0]?.score ?? 0) - (a.categories[0]?.score ?? 0))[0];
  const faceBox = faceDetection?.boundingBox;
  const face = faceBox
    ? {
        x: faceBox.originX / scale,
        y: faceBox.originY / scale,
        width: faceBox.width / scale,
        height: faceBox.height / scale,
      }
    : null;

  const pose = tasks.poseLandmarker.detect(analysisCanvas).landmarks[0];
  const normalizedPerson = pose ? getPersonBounds(pose) : null;
  const person = normalizedPerson
    ? {
        x: normalizedPerson.x * image.naturalWidth,
        y: normalizedPerson.y * image.naturalHeight,
        width: normalizedPerson.width * image.naturalWidth,
        height: normalizedPerson.height * image.naturalHeight,
      }
    : null;
  return { face, person };
};
