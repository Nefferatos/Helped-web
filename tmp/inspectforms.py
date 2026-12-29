from pathlib import Path
import pdfplumber
for pat in ['1. Draft*Mandira*.pdf','12. HAND*pdf']:
 f=next((Path.home()/'Downloads').glob(pat))
 with pdfplumber.open(f) as pdf:
  print(len(pdf.pages),f.stat().st_size)
  for p in pdf.pages:
   print(p.width,p.height,len(p.annots),p.extract_text()[:3500])
