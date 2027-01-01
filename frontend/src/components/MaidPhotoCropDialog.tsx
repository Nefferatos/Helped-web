import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { detectMaidPhoto } from "@/lib/maidPhotoVision";
import {
  canvasToJpegFile,
  moveCropWithinImage,
  resizePassportCrop,
  type CropRect,
  type ResizeHandle,
} from "@/lib/maidPhotoCrop";

type MaidPhotoCropDialogProps = {
  file: File | null;
  manualSlot: number;
  onCancel: () => void;
  onSave: (passportFile: File, fullBodyFile: File) => void;
  onManualUpload: (file: File, slot: number) => void;
};

type Point = { x: number; y: number };

const PASSPORT_RATIO = 240 / 300;
const FULL_BODY_RATIO = 240 / 400;
const RESIZE_HANDLES: ResizeHandle[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

const containCrop = (imageWidth: number, imageHeight: number, ratio: number, bounds: CropRect): CropRect => {
  const padding = 1.12;
  let height = Math.max(bounds.height * padding, (bounds.width * padding) / ratio);
  let width = height * ratio;
  const scale = Math.min(1, imageWidth / width, imageHeight / height);
  width *= scale;
  height *= scale;
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const x = Math.min(imageWidth - width, Math.max(0, centerX - width / 2));
  const y = Math.min(imageHeight - height, Math.max(0, centerY - height / 2));
  return { x, y, width, height };
};

const passportCropFromFace = (imageWidth: number, imageHeight: number, face: CropRect): CropRect => {
  return containCrop(imageWidth, imageHeight, PASSPORT_RATIO, {
    x: face.x - face.width * 0.3,
    y: face.y - face.height * 0.4,
    width: face.width * 1.6,
    height: face.height * 2.15,
  });
};

const drawCropToCanvas = (image: HTMLImageElement, crop: CropRect, width: number, height: number) => {
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const context = output.getContext("2d");
  if (!context) throw new Error("Could not crop this photo");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  return output;
};

const MaidPhotoCropDialog = ({ file, manualSlot, onCancel, onSave, onManualUpload }: MaidPhotoCropDialogProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<{ imageX: number; imageY: number; imageWidth: number; imageHeight: number; scale: number } | null>(null);
  const dragRef = useRef<{
    pointerX: number;
    pointerY: number;
    crop: CropRect;
    pointerSource: Point;
    mode: "move-passport" | "move-full-body" | "resize-passport";
    handle?: ResizeHandle;
  } | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [passportCrop, setPassportCrop] = useState<CropRect | null>(null);
  const [fullBodyCrop, setFullBodyCrop] = useState<CropRect | null>(null);
  const [faceBox, setFaceBox] = useState<CropRect | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [bodyDetected, setBodyDetected] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    setImageReady(false);
    setPassportCrop(null);
    setFullBodyCrop(null);
    setFaceBox(null);
    setFaceDetected(false);
    setBodyDetected(false);
    setError("");
    setDetecting(true);

    image.onload = async () => {
      imageRef.current = image;
      try {
        const detected = await detectMaidPhoto(image);
        if (cancelled) return;

        const face = detected.face;
        const normalizedFallback = {
          x: image.naturalWidth * 0.2,
          y: image.naturalHeight * 0.08,
          width: image.naturalWidth * 0.6,
          height: image.naturalHeight * 0.36,
        };
        const passportBounds = face
          ? {
              x: face.x - face.width * 0.35,
              y: face.y - face.height * 0.35,
              width: face.width * 1.7,
              height: face.height * 2.1,
            }
          : normalizedFallback;
        const fullBodyBounds = detected.person ?? {
          x: 0,
          y: 0,
          width: image.naturalWidth,
          height: image.naturalHeight,
        };

        setFaceBox(face);
        setFaceDetected(Boolean(face));
        setBodyDetected(Boolean(detected.person));
        setPassportCrop(face
          ? passportCropFromFace(image.naturalWidth, image.naturalHeight, face)
          : containCrop(image.naturalWidth, image.naturalHeight, PASSPORT_RATIO, passportBounds));
        setFullBodyCrop(containCrop(image.naturalWidth, image.naturalHeight, FULL_BODY_RATIO, fullBodyBounds));
      } catch {
        if (cancelled) return;
        setError("AI detection could not load. Check your connection, or use manual upload.");
        const fallbackBounds = {
          x: image.naturalWidth * 0.2,
          y: image.naturalHeight * 0.08,
          width: image.naturalWidth * 0.6,
          height: image.naturalHeight * 0.36,
        };
        setPassportCrop(containCrop(image.naturalWidth, image.naturalHeight, PASSPORT_RATIO, fallbackBounds));
        setFullBodyCrop(containCrop(image.naturalWidth, image.naturalHeight, FULL_BODY_RATIO, {
          x: 0,
          y: 0,
          width: image.naturalWidth,
          height: image.naturalHeight,
        }));
      } finally {
        if (!cancelled) {
          setImageReady(true);
          setDetecting(false);
        }
      }
    };
    image.onerror = () => {
      if (!cancelled) {
        setError("This image could not be opened. Choose a different photo.");
        setDetecting(false);
      }
    };
    image.src = objectUrl;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
      imageRef.current = null;
      setImageReady(false);
    };
  }, [file]);

  const drawStage = useCallback(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    const passport = passportCrop;
    const fullBody = fullBodyCrop;
    if (!canvas || !image || !passport || !fullBody) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.fillStyle = "#737373";
    context.fillRect(0, 0, width, height);

    const scale = Math.min((width * 0.68) / image.naturalWidth, (height * 0.9) / image.naturalHeight);
    const imageWidth = image.naturalWidth * scale;
    const imageHeight = image.naturalHeight * scale;
    const imageX = (width - imageWidth) / 2;
    const imageY = (height - imageHeight) / 2;
    stageRef.current = { imageX, imageY, imageWidth, imageHeight, scale };
    context.drawImage(image, imageX, imageY, imageWidth, imageHeight);

    const toStage = (crop: CropRect) => ({
      x: imageX + crop.x * scale,
      y: imageY + crop.y * scale,
      width: crop.width * scale,
      height: crop.height * scale,
    });
    const body = toStage(fullBody);
    const passportStage = toStage(passport);

    context.fillStyle = "rgba(25, 25, 25, 0.48)";
    context.fillRect(0, 0, width, Math.max(0, body.y));
    context.fillRect(0, body.y, Math.max(0, body.x), body.height);
    context.fillRect(body.x + body.width, body.y, Math.max(0, width - body.x - body.width), body.height);
    context.fillRect(0, body.y + body.height, width, Math.max(0, height - body.y - body.height));

    context.save();
    context.strokeStyle = "#3b82f6";
    context.lineWidth = 2;
    context.setLineDash([6, 5]);
    context.strokeRect(body.x, body.y, body.width, body.height);
    context.restore();

    context.save();
    context.strokeStyle = "#3b82f6";
    context.lineWidth = 2;
    context.strokeRect(passportStage.x, passportStage.y, passportStage.width, passportStage.height);
    context.strokeStyle = "rgba(255,255,255,0.65)";
    context.lineWidth = 1;
    context.setLineDash([3, 5]);
    for (let part = 1; part < 3; part += 1) {
      const gridX = passportStage.x + passportStage.width * part / 3;
      const gridY = passportStage.y + passportStage.height * part / 3;
      context.beginPath();
      context.moveTo(gridX, passportStage.y);
      context.lineTo(gridX, passportStage.y + passportStage.height);
      context.stroke();
      context.beginPath();
      context.moveTo(passportStage.x, gridY);
      context.lineTo(passportStage.x + passportStage.width, gridY);
      context.stroke();
    }
    context.restore();

    const handlePoints: Record<ResizeHandle, Point> = {
      nw: { x: passportStage.x, y: passportStage.y },
      n: { x: passportStage.x + passportStage.width / 2, y: passportStage.y },
      ne: { x: passportStage.x + passportStage.width, y: passportStage.y },
      e: { x: passportStage.x + passportStage.width, y: passportStage.y + passportStage.height / 2 },
      se: { x: passportStage.x + passportStage.width, y: passportStage.y + passportStage.height },
      s: { x: passportStage.x + passportStage.width / 2, y: passportStage.y + passportStage.height },
      sw: { x: passportStage.x, y: passportStage.y + passportStage.height },
      w: { x: passportStage.x, y: passportStage.y + passportStage.height / 2 },
    };
    context.save();
    context.fillStyle = "#ffffff";
    context.strokeStyle = "#3b82f6";
    context.lineWidth = 2;
    for (const handle of RESIZE_HANDLES) {
      const point = handlePoints[handle];
      context.fillRect(point.x - 4, point.y - 4, 8, 8);
      context.strokeRect(point.x - 4, point.y - 4, 8, 8);
    }
    context.restore();

    if (faceBox) {
      const face = toStage(faceBox);
      context.save();
      context.strokeStyle = "#22c55e";
      context.lineWidth = 2;
      context.setLineDash([5, 4]);
      context.strokeRect(face.x, face.y, face.width, face.height);
      context.restore();
      context.font = "bold 12px Arial";
      const labelWidth = 100;
      const labelY = Math.max(0, face.y - 20);
      context.fillStyle = "rgba(34, 197, 94, 0.9)";
      context.fillRect(face.x, labelY, labelWidth, 20);
      context.fillStyle = "#0f172a";
      context.fillText("Face Detected", face.x + 5, labelY + 14);
    }

    const drawLabel = (label: string, x: number, y: number, color: string) => {
      context.font = "bold 12px Arial";
      const labelWidth = context.measureText(label).width + 16;
      context.fillStyle = color;
      context.fillRect(x, y, labelWidth, 22);
      context.fillStyle = "#ffffff";
      context.fillText(label, x + 8, y + 15);
    };
    drawLabel("Passport Photo", passportStage.x + 2, passportStage.y + passportStage.height - 24, "rgba(29, 78, 216, 0.85)");
    drawLabel("Full Body Photo", body.x + 2, body.y + body.height - 24, "rgba(29, 78, 216, 0.85)");
  }, [faceBox, fullBodyCrop, passportCrop]);

  useEffect(() => {
    if (!imageReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(drawStage);
    observer.observe(canvas);
    drawStage();
    return () => observer.disconnect();
  }, [drawStage, imageReady]);

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current;
    const image = imageRef.current;
    if (!stage || !image || !passportCrop || !fullBodyCrop) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) * event.currentTarget.clientWidth / rect.width;
    const y = (event.clientY - rect.top) * event.currentTarget.clientHeight / rect.height;
    const cropX = stage.imageX + passportCrop.x * stage.scale;
    const cropY = stage.imageY + passportCrop.y * stage.scale;
    const cropWidth = passportCrop.width * stage.scale;
    const cropHeight = passportCrop.height * stage.scale;
    const handlePoints: Record<ResizeHandle, Point> = {
      nw: { x: cropX, y: cropY },
      n: { x: cropX + cropWidth / 2, y: cropY },
      ne: { x: cropX + cropWidth, y: cropY },
      e: { x: cropX + cropWidth, y: cropY + cropHeight / 2 },
      se: { x: cropX + cropWidth, y: cropY + cropHeight },
      s: { x: cropX + cropWidth / 2, y: cropY + cropHeight },
      sw: { x: cropX, y: cropY + cropHeight },
      w: { x: cropX, y: cropY + cropHeight / 2 },
    };
    const hitRadius = 12;
    const activeHandle = RESIZE_HANDLES.find((handle) => {
      const point = handlePoints[handle];
      return Math.hypot(x - point.x, y - point.y) <= hitRadius;
    });
    const bodyX = stage.imageX + fullBodyCrop.x * stage.scale;
    const bodyY = stage.imageY + fullBodyCrop.y * stage.scale;
    const bodyWidth = fullBodyCrop.width * stage.scale;
    const bodyHeight = fullBodyCrop.height * stage.scale;
    const insidePassportCrop = x >= cropX && x <= cropX + cropWidth && y >= cropY && y <= cropY + cropHeight;
    const insideFullBodyCrop = x >= bodyX && x <= bodyX + bodyWidth && y >= bodyY && y <= bodyY + bodyHeight;
    if (!activeHandle && !insidePassportCrop && !insideFullBodyCrop) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      crop: activeHandle || insidePassportCrop ? passportCrop : fullBodyCrop,
      pointerSource: {
        x: (x - stage.imageX) / stage.scale,
        y: (y - stage.imageY) / stage.scale,
      },
      mode: activeHandle
        ? "resize-passport"
        : insidePassportCrop
          ? "move-passport"
          : "move-full-body",
      handle: activeHandle,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const image = imageRef.current;
    const stage = stageRef.current;
    if (!drag || !image || !stage) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const sourceDeltaX = (event.clientX - drag.pointerX) * event.currentTarget.clientWidth / rect.width / stage.scale;
    const sourceDeltaY = (event.clientY - drag.pointerY) * event.currentTarget.clientHeight / rect.height / stage.scale;
    if (drag.mode === "resize-passport" && drag.handle) {
      setPassportCrop(resizePassportCrop(
        drag.crop,
        drag.handle,
        {
          x: drag.pointerSource.x + sourceDeltaX,
          y: drag.pointerSource.y + sourceDeltaY,
        },
        image.naturalWidth,
        image.naturalHeight,
      ));
      return;
    }
    const movedCrop = moveCropWithinImage(
      drag.crop,
      sourceDeltaX,
      sourceDeltaY,
      image.naturalWidth,
      image.naturalHeight,
    );
    if (drag.mode === "move-full-body") setFullBodyCrop(movedCrop);
    else setPassportCrop(movedCrop);
  };

  const handleSave = async () => {
    const image = imageRef.current;
    if (!file || !image || !passportCrop || !fullBodyCrop || saving || detecting) return;
    setSaving(true);
    setError("");
    try {
      const passportCanvas = drawCropToCanvas(image, passportCrop, 240, 300);
      const fullBodyCanvas = drawCropToCanvas(image, fullBodyCrop, 240, 400);
      const baseName = file.name.replace(/\.[^.]+$/, "") || "maid-photo";
      const [passportFile, fullBodyFile] = await Promise.all([
        canvasToJpegFile(passportCanvas, `${baseName}-passport.jpg`),
        canvasToJpegFile(fullBodyCanvas, `${baseName}-full-body.jpg`),
      ]);
      onSave(passportFile, fullBodyFile);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not crop this photo");
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent
        className="max-h-[96vh] max-w-none gap-0 overflow-hidden border-0 p-0"
        style={{ width: "min(98vw, 1800px)", maxHeight: "96vh" }}
      >
        <DialogHeader className="relative h-[52px] border-b border-slate-200 px-5 text-left [&>button]:hidden">
          <DialogTitle className="flex h-full items-center gap-2 pr-12 text-sm font-medium text-slate-700">
            <span className="rounded bg-emerald-500 px-2 py-1 text-[11px] font-extrabold uppercase leading-none text-white">New</span>
            <span>
              Crop the face &amp; shoulders — passport photo saved at <strong>240 × 300 px</strong> (was 100 × 125) for a sharper photo.
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            AI detects the face and body. Move or resize the passport crop; its 4:5 ratio stays fixed.
          </DialogDescription>
          <button
            type="button"
            aria-label="Close crop dialog"
            onClick={onCancel}
            disabled={saving}
            className="absolute right-4 top-3 flex h-8 w-8 items-center justify-center rounded-full text-slate-900 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-6 w-6" />
          </button>
        </DialogHeader>

        <div className="flex flex-col items-center bg-white">
          <div className="relative w-full bg-[#737373]">
            <div className="absolute left-1/2 top-2 z-10 -translate-x-1/2 whitespace-nowrap text-[12px] font-bold text-white">
              Drag either crop box to move it. Use the <span className="text-green-400">Passport Photo</span> handles to resize (4:5 ratio).
              {" "}<span className="text-blue-300">Full Body Photo</span> starts auto-cropped by AI (3:5 ratio).
            </div>
            <canvas
              ref={canvasRef}
              aria-label="Passport and full-body crop preview"
              className="block h-[min(74vh,660px)] min-h-[360px] w-full touch-none cursor-move"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
            />
          </div>

          <div className="flex min-h-[112px] w-full flex-col items-center justify-center gap-2 border-t border-slate-100 px-5 py-3">
            {detecting && <p className="text-sm text-slate-600">AI is detecting face and body…</p>}
            {imageReady && !detecting && (
              <p className="text-xs font-semibold text-slate-600">
                {faceDetected && bodyDetected
                  ? "Face and full body detected"
                  : "AI needs a clear face and full-body photo — choose a full-body source or use manual upload"}
              </p>
            )}
            {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={!imageReady || detecting || saving || !faceDetected || !bodyDetected || !passportCrop || !fullBodyCrop}
              className="h-9 rounded-md bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"
            >
              {saving ? "Preparing…" : "Submit"}
            </Button>
            <button
              type="button"
              onClick={() => file && onManualUpload(file, manualSlot)}
              disabled={!file || saving}
              className="text-sm font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
            >
              Not satisfied? Manual upload
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MaidPhotoCropDialog;
