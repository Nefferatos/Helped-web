import * as pdfjs from "../frontend/node_modules/pdfjs-dist/legacy/build/pdf.mjs";
import fs from "node:fs";
const files = [
  "C:/Users/JIM/Downloads/Mingma Tamang from Darjeeling - Transfer - Married.PDF",
  "C:/Users/JIM/Downloads/IND-DAR-PRI-8590-bio-data.pdf",
];
for (const file of files) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(file)), disableWorker: true }).promise;
  console.log("FILE", file, "PAGES", doc.numPages);
  for (let n = 1; n <= Math.min(2, doc.numPages); n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    console.log("PAGE", n, "SIZE", page.view.join(","));
    console.log(content.items.filter(x => x.str?.trim()).slice(0, 75).map(x => {
      const [, , , , e, f] = x.transform;
      return `${x.str.replace(/\s+/g, " ")}|x=${Math.round(e)}|y=${Math.round(f)}|w=${Math.round(x.width)}|h=${Math.round(x.height)}`;
    }).join("\n"));
  }
}
