import pypdfium2 as pdf
from pathlib import Path
for i,pat in enumerate(['1. Draft*Mandira*.pdf','12. HAND*pdf']):
 d=pdf.PdfDocument(next((Path.home()/'Downloads').glob(pat))); d[0].render(scale=1.3,draw_annots=False).to_pil().save('tmp/orig%d.png'%i)
