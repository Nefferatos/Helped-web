from pathlib import Path
import pypdfium2 as pdf, zipfile,xml.etree.ElementTree as E
from PIL import Image
d=Path.home()/'Downloads'
p=d/'Rinzin-Management-Presentation.pptx'
with zipfile.ZipFile(p) as z:
 print(z.testzip(),len([k for k in z.namelist() if k.startswith('ppt/notesSlides/notesSlide') and k.endswith('.xml')]))
 for k in z.namelist():
  if k.endswith('.xml'):E.fromstring(z.read(k))
doc=pdf.PdfDocument(p.with_suffix('.pdf'));print(len(doc))
sheet=Image.new('RGB',(960,1080),'#ddd')
for i,page in enumerate(doc):sheet.paste(page.render(scale=1/3).to_pil(),(i%3*320,i//3*180))
sheet.save('tmp/deck-check.png')
with zipfile.ZipFile(d/'Rinzin-Presentation-Kit.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in [p,p.with_suffix('.pdf'),d/'Phase-4-WP-Draft-Sample.pdf',d/'Phase-4-Handover-12-Sample.pdf']:z.write(f,f.name)
