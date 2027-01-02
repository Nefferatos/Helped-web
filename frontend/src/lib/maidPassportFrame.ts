export const PASSPORT_BACKGROUNDS = [
  { id: "manipur-new", label: "Manipur - NEW", color: "#974A9F" },
  { id: "myanmar-new", label: "Myanmar - NEW", color: "#EF0000" },
  { id: "transfer-maid", label: "Transfer", color: "#00DD00" },
  { id: "punjabi-maid", label: "Punjabi", color: "#FFE600" },
  { id: "darjeeling-new", label: "Darjeeling - NEW", color: "#000000" },
  { id: "mizoram-new", label: "Mizoram-New", color: "#000000" },
  { id: "ex-singapore", label: "EX SINGAPORE", color: "#282879" },
  { id: "ex-middle-east", label: "Ex Middle East", color: "#25243D" },
  { id: "indo-new", label: "Indo - New", color: "#000000" },
  { id: "ex-malaysia", label: "EX MALAYSIA", color: "#90DD4D" },
  { id: "assam-new", label: "Assam - New", color: "#000000" },
  { id: "arunachal-new", label: "ARUNACHAL - New", color: "#17263A" },
  { id: "filipino-new", label: "FILIPINO-NEW", color: "#000000" },
  { id: "ex-kuwait", label: "EX-KUWAIT", color: "#58439D" },
  { id: "ex-taiwan", label: "EX-TAIWAN", color: "#3A3A70" },
  { id: "naga-new", label: "NAGA - NEW", color: "#111111" },
] as const;

export type PassportBgId = typeof PASSPORT_BACKGROUNDS[number]["id"];
export type PassportFramePreset = typeof PASSPORT_BACKGROUNDS[number];

const normalize = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Selects the agency photo card from explicit application facts only. */
export const resolveApplicantPassportFrame = (input: {
  nationality: string;
  placeOfBirth: string;
  employmentPreference: string;
  workedInSingapore: string;
}): PassportFramePreset | null => {
  const nationality = normalize(input.nationality);
  const birthplace = normalize(input.placeOfBirth);
  const preference = normalize(input.employmentPreference);
  const workedInSingapore = normalize(input.workedInSingapore) === "yes";

  if (preference.includes("transfer")) return PASSPORT_BACKGROUNDS.find((frame) => frame.id === "transfer-maid")!;
  if (workedInSingapore) return PASSPORT_BACKGROUNDS.find((frame) => frame.id === "ex-singapore")!;

  const placeRules: Array<[RegExp, PassportBgId]> = [
    [/\bmizoram\b/, "mizoram-new"],
    [/\bmanipur\b/, "manipur-new"],
    [/\bdarjeeling\b/, "darjeeling-new"],
    [/\bassam\b/, "assam-new"],
    [/\barunachal(?: pradesh)?\b/, "arunachal-new"],
    [/\bnagaland\b|\bnaga\b/, "naga-new"],
    [/\bpunjab\b|\bpunjabi\b/, "punjabi-maid"],
  ];
  const placeMatch = placeRules.find(([pattern]) => pattern.test(birthplace));
  if (placeMatch) return PASSPORT_BACKGROUNDS.find((frame) => frame.id === placeMatch[1]) ?? null;

  const nationalityRules: Array<[RegExp, PassportBgId]> = [
    [/\bindonesian\b|\bindonesia\b/, "indo-new"],
    [/\bfilipino\b|\bphilippine(?:s)?\b/, "filipino-new"],
    [/\bmyanmar\b|\bburmese\b/, "myanmar-new"],
  ];
  const nationalityMatch = nationalityRules.find(([pattern]) => pattern.test(nationality));
  return nationalityMatch ? PASSPORT_BACKGROUNDS.find((frame) => frame.id === nationalityMatch[1]) ?? null : null;
};

const FRAME_BORDER_RATIO = 0.03;
const FRAME_LABEL_RATIO = 0.16;
const FRAME_LABEL_BORDER_RATIO = 0.006;
const REFERENCE_PHOTO_WIDTH = 100;
const REFERENCE_PHOTO_HEIGHT = 125;
const REFERENCE_BORDER_WIDTH = Math.round(REFERENCE_PHOTO_WIDTH * FRAME_BORDER_RATIO);
const REFERENCE_LABEL_HEIGHT = Math.round(REFERENCE_PHOTO_HEIGHT * FRAME_LABEL_RATIO);
const REFERENCE_FRAME_HEIGHT = REFERENCE_BORDER_WIDTH + REFERENCE_PHOTO_HEIGHT + REFERENCE_LABEL_HEIGHT;

export const PASSPORT_FRAME_ASPECT_RATIO =
  `${REFERENCE_PHOTO_WIDTH + REFERENCE_BORDER_WIDTH * 2} / ${REFERENCE_FRAME_HEIGHT}`;
export const PASSPORT_FRAME_LABEL_HEIGHT_RATIO =
  `${(REFERENCE_LABEL_HEIGHT / REFERENCE_FRAME_HEIGHT) * 100}%`;

export const applyPassportBackground = (photoDataUrl: string, frameColor: string, frameLabel: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const sourceW = img.naturalWidth || 400;
      const sourceH = img.naturalHeight || 500;
      const scale = Math.min(1, 800 / sourceW, 1000 / sourceH);
      const imgW = Math.max(1, Math.round(sourceW * scale));
      const imgH = Math.max(1, Math.round(sourceH * scale));
      const borderW = Math.round(imgW * FRAME_BORDER_RATIO);
      const labelH = Math.round(imgH * FRAME_LABEL_RATIO);
      const labelBorderW = Math.max(2, Math.round(imgW * FRAME_LABEL_BORDER_RATIO));
      const frameW = imgW + borderW * 2;
      const frameH = borderW + imgH + labelH;
      const canvas = document.createElement("canvas");
      canvas.width = frameW;
      canvas.height = frameH;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("Canvas not supported")); return; }
      ctx.fillStyle = frameColor;
      ctx.fillRect(0, 0, frameW, frameH);
      if (frameColor === "#FFFFFF") {
        const outerW = Math.max(3, Math.round(imgW * 0.008));
        ctx.strokeStyle = "#9333ea";
        ctx.lineWidth = outerW;
        ctx.strokeRect(outerW / 2, outerW / 2, frameW - outerW, frameH - outerW);
      }
      ctx.fillStyle = frameColor;
      ctx.fillRect(borderW, borderW, imgW, imgH);
      ctx.drawImage(img, borderW, borderW, imgW, imgH);
      const labelY = borderW + imgH;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, labelY, frameW, labelH);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = labelBorderW;
      ctx.strokeRect(labelBorderW / 2, labelY + labelBorderW / 2, frameW - labelBorderW, labelH - labelBorderW);
      ctx.fillStyle = "#000000";
      ctx.font = `bold ${Math.round(labelH * 0.5)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(frameLabel.toUpperCase(), frameW / 2, labelY + labelH / 2, frameW - labelBorderW * 2 - 8);
      try {
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error("Failed to encode framed photo")); return; }
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read framed photo"));
          reader.readAsDataURL(blob);
        }, "image/jpeg", 0.92);
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Failed to encode framed photo"));
      }
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.crossOrigin = "anonymous";
    img.src = photoDataUrl;
  });

export const framePassportPhotoFile = async (file: File, preset: PassportFramePreset): Promise<File> => {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the passport photo"));
    reader.readAsDataURL(file);
  });
  const framedDataUrl = await applyPassportBackground(dataUrl, preset.color, preset.label);
  const response = await fetch(framedDataUrl);
  const blob = await response.blob();
  const stem = file.name.replace(/\.[^.]+$/, "") || "passport-photo";
  return new File([blob], `${stem}-${preset.id}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
};
