import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// jsPDF builds the draft synchronously. Embed the existing website asset at build time.
const bytes = readFileSync(resolve(__dirname, "public/maid_agency_logo_81.jpg"));
export const pdfBrand = { __AGENCY_JPEG__: JSON.stringify("data:image/jpeg;base64," + bytes.toString("base64")) };
