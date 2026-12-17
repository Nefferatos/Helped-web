import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

type MaidPhotoCropDialogProps = {
  file: File | null;
  aspectRatio: number;
  outputWidth: number;
  outputHeight: number;
  title: string;
  onCancel: () => void;
  onSave: (file: File) => void;
};

type CropCenter = { x: number; y: number };

const MaidPhotoCropDialog = ({ file, aspectRatio, outputWidth, outputHeight, title, onCancel, onSave }: MaidPhotoCropDialogProps) => {
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ pointerX: number; pointerY: number; center: CropCenter } | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<CropCenter>({ x: 0.5, y: 0.5 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      imageRef.current = image;
      setImageReady(true);
    };
    image.onerror = () => setError("This image could not be opened. Choose a different photo.");
    image.src = objectUrl;
    return () => {
      URL.revokeObjectURL(objectUrl);
      imageRef.current = null;
      setImageReady(false);
      setZoom(1);
      setCenter({ x: 0.5, y: 0.5 });
      setError("");
    };
  }, [file]);

  const getCropRect = useCallback((image: HTMLImageElement, currentZoom: number, currentCenter: CropCenter) => {
    const imageAspect = image.naturalWidth / image.naturalHeight;
    let width = imageAspect > aspectRatio ? image.naturalHeight * aspectRatio : image.naturalWidth;
    let height = imageAspect > aspectRatio ? image.naturalHeight : image.naturalWidth / aspectRatio;
    width /= currentZoom;
    height /= currentZoom;
    const centerX = Math.min(image.naturalWidth - width / 2, Math.max(width / 2, currentCenter.x * image.naturalWidth));
    const centerY = Math.min(image.naturalHeight - height / 2, Math.max(height / 2, currentCenter.y * image.naturalHeight));
    return { x: centerX - width / 2, y: centerY - height / 2, width, height };
  }, [aspectRatio]);

  const drawCrop = useCallback((canvas: HTMLCanvasElement, width: number, height: number) => {
    const image = imageRef.current;
    if (!image) return false;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return false;
    const crop = getCropRect(image, zoom, center);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    return true;
  }, [center, getCropRect, zoom]);

  useEffect(() => {
    const canvas = previewRef.current;
    if (canvas && imageReady) drawCrop(canvas, outputWidth * 2, outputHeight * 2);
  }, [drawCrop, imageReady, outputHeight, outputWidth]);

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerX: event.clientX, pointerY: event.clientY, center };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const image = imageRef.current;
    if (!drag || !image) return;
    const crop = getCropRect(image, zoom, drag.center);
    const rect = event.currentTarget.getBoundingClientRect();
    const x = drag.center.x - ((event.clientX - drag.pointerX) / rect.width) * (crop.width / image.naturalWidth);
    const y = drag.center.y - ((event.clientY - drag.pointerY) / rect.height) * (crop.height / image.naturalHeight);
    const minX = crop.width / (2 * image.naturalWidth);
    const minY = crop.height / (2 * image.naturalHeight);
    setCenter({ x: Math.min(1 - minX, Math.max(minX, x)), y: Math.min(1 - minY, Math.max(minY, y)) });
  };

  const handleSave = async () => {
    const preview = previewRef.current;
    if (!file || !preview || !imageRef.current || saving) return;
    setSaving(true);
    setError("");
    try {
      const output = document.createElement("canvas");
      if (!drawCrop(output, outputWidth, outputHeight)) throw new Error("Could not crop this photo");
      const blob = await new Promise<Blob>((resolve, reject) => output.toBlob((value) => value ? resolve(value) : reject(new Error("Could not prepare the cropped photo")), "image/jpeg", 0.92));
      const name = file.name.replace(/\.[^.]+$/, "") || "maid-photo";
      onSave(new File([blob], `${name}-cropped.jpg`, { type: "image/jpeg", lastModified: Date.now() }));
    } catch (cropError) {
      setError(cropError instanceof Error ? cropError.message : "Could not crop this photo");
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-2xl overflow-hidden p-0">
        <DialogHeader className="border-b px-6 py-4 text-left">
          <DialogTitle>Crop {title}</DialogTitle>
          <DialogDescription>{title === "passport photo" ? "Drag to center the face and shoulders, then adjust the zoom before saving." : "Drag to position the full body inside the frame, then adjust the zoom before saving."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 bg-slate-100 px-5 py-5">
          <div className="max-h-[60vh] max-w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-900 shadow-inner">
            <canvas
              ref={previewRef}
              aria-label={`${title} crop preview`}
              className="block max-h-[60vh] max-w-full touch-none cursor-move object-contain"
              style={{ width: `min(440px, 78vw)`, height: "auto", aspectRatio: `${outputWidth} / ${outputHeight}` }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
            />
          </div>
          {!imageReady && !error && <p className="text-sm text-slate-600">Loading photo…</p>}
          <div className="w-full max-w-md">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-700"><span>Zoom</span><span>{zoom.toFixed(1)}×</span></div>
            <Slider value={[zoom]} min={1} max={3} step={0.05} onValueChange={(value) => setZoom(value[0] ?? 1)} aria-label="Photo zoom" />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}
        </div>
        <DialogFooter className="border-t bg-white px-6 py-4">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
          <Button type="button" onClick={() => void handleSave()} disabled={!imageReady || saving}>{saving ? "Preparing…" : `Save ${outputWidth} × ${outputHeight} photo`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MaidPhotoCropDialog;
