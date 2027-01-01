import { agencyMark } from "./pdfBrand";

const sections = ["Personal profile", "Skills & evaluation", "Employment history", "Remarks & signatures", "Agency details"];
const navy = "#102D49";
const teal = "#006D69";

// Coordinates follow the original A4 sheets. Tint the existing headings without
// replacing their wording or moving any form, photo or signature coordinates.
const bands: [number, number, number][][] = [
  [[114, 19, 350], [138, 16, 350], [516, 19, 565]],
  [[68, 17, 565], [153, 19, 565], [180, 16, 565]],
  [[66, 18, 565], [90, 16, 565], [271, 17, 565], [340, 17, 565], [512, 19, 565]],
  [[66, 17, 565], [623, 17, 565]],
];

export function styleContractBiodata(ctx: CanvasRenderingContext2D, page: number, total: number) {
  ctx.save();
  ctx.setTransform(ctx.canvas.width / 595.28, 0, 0, ctx.canvas.height / 841.89, 0, 0);
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  if (page <= 4) {
    // Keep the original agency licence, address and telephone block.
    rect("#fff", 0, 0, 103, 44);
    rect("#fff", 0, 44, 596, 15);
    rect(navy, 425, 6, 142, 34);
    rect(teal, 421, 6, 4, 34);
    rect(teal, 29, 48, 538, 1.5);
    ctx.globalCompositeOperation = "multiply";
    for (const [y, height, end] of bands[page - 1]) {
      rect("#e5f3f4", 29, y, end - 29, height);
      rect(teal, 29, y, 3, height);
    }
    if (page === 2) rect("#badfe6", 29, 323, 538, 62);
    if (page === 3) rect("#badfe6", 29, 115, 540, 48);
    ctx.globalCompositeOperation = "source-over";
    if (page === 1) {
      rect("#fff", 25, 60, 545, 29);
      // Clear only the old photo frame, leaving the portrait untouched.
      rect("#fff", 360, 153, 211, 9);
      rect("#fff", 360, 162, 14, 316);
      rect("#fff", 556, 162, 15, 316);
      rect("#fff", 360, 478, 211, 12);
      ctx.strokeStyle = teal;
      ctx.lineWidth = 1;
      ctx.strokeRect(363, 155, 203, 326);
    }
  } else {
    rect(navy, 29, 12, 538, 34);
    rect(teal, 29, 12, 4, 34);
  }
  rect("#fff", 0, 789, 596, 10);
  rect(teal, 29, 795, 538, 1.2);
  ctx.fillStyle = navy;
  ctx.font = "bold 9px Arial";
  ctx.textAlign = "right";
  ctx.fillText("PAGE  " + page + "  /  " + total, 566, 831);
  ctx.restore();
}

export function labelContractBiodata(pdf: Pick<InstanceType<import("./maidExport").JsPDFConstructor>, "addImage" | "setFont" | "setFontSize" | "setTextColor" | "text">, page: number) {
  if (page <= 4) pdf.addImage(agencyMark, "JPEG", 10, 2, 25, 10.3);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(10);
  pdf.text(sections[page - 1], 175, page <= 4 ? 9.3 : 11.4, { align: "center" });
  pdf.setTextColor(16, 45, 73);
  if (page === 1) {
    pdf.setFontSize(15);
    pdf.text("BIO-DATA OF FOREIGN DOMESTIC WORKER (FDW)", 105, 28.5, { align: "center" });
  }
  pdf.setFontSize(9);
  pdf.text("MAID BIODATA   /   UNSIGNED REVIEW", 10, 293);
  pdf.setFont("helvetica", "normal");
  pdf.text("rinzinagency.com", 105, 293, { align: "center" });
}
