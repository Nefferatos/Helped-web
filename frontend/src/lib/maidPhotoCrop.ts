export type CropRect = { x: number; y: number; width: number; height: number };
export type ResizeHandle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

type Point = { x: number; y: number };

const PASSPORT_RATIO = 240 / 300;

export const canvasToJpegFile = async (canvas: Pick<HTMLCanvasElement, "toBlob">, name: string) => {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => value ? resolve(value) : reject(new Error("Could not prepare the cropped photo")),
      "image/jpeg",
      0.92,
    );
  });
  return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
};

export const resizePassportCrop = (
  crop: CropRect,
  handle: ResizeHandle,
  pointer: Point,
  imageWidth: number,
  imageHeight: number,
): CropRect => {
  const isWest = handle.includes("w");
  const isEast = handle.includes("e");
  const isNorth = handle.includes("n");
  const isSouth = handle.includes("s");
  const isCorner = (isWest || isEast) && (isNorth || isSouth);
  const anchorX = isWest ? crop.x + crop.width : isEast ? crop.x : crop.x + crop.width / 2;
  const anchorY = isNorth ? crop.y + crop.height : isSouth ? crop.y : crop.y + crop.height / 2;
  const widthFromX = Math.abs(pointer.x - anchorX);
  const widthFromY = Math.abs(pointer.y - anchorY) * PASSPORT_RATIO;
  let requestedWidth = isCorner
    ? (widthFromX >= widthFromY ? widthFromX : widthFromY)
    : isWest || isEast
      ? widthFromX
      : Math.abs(pointer.y - anchorY) * PASSPORT_RATIO;
  const horizontalLimit = isWest
    ? anchorX
    : isEast
      ? imageWidth - anchorX
      : Math.min(anchorX, imageWidth - anchorX) * 2;
  const verticalLimit = isNorth
    ? anchorY
    : isSouth
      ? imageHeight - anchorY
      : Math.min(anchorY, imageHeight - anchorY) * 2;
  const maxWidth = Math.min(horizontalLimit, verticalLimit * PASSPORT_RATIO);
  const minWidth = Math.min(64, maxWidth);
  requestedWidth = Math.min(maxWidth, Math.max(minWidth, requestedWidth));
  const width = requestedWidth;
  const height = width / PASSPORT_RATIO;
  const x = isWest ? anchorX - width : isEast ? anchorX : anchorX - width / 2;
  const y = isNorth ? anchorY - height : isSouth ? anchorY : anchorY - height / 2;
  return { x, y, width, height };
};

export const moveCropWithinImage = (
  crop: CropRect,
  deltaX: number,
  deltaY: number,
  imageWidth: number,
  imageHeight: number,
): CropRect => ({
  ...crop,
  x: Math.min(imageWidth - crop.width, Math.max(0, crop.x + deltaX)),
  y: Math.min(imageHeight - crop.height, Math.max(0, crop.y + deltaY)),
});
