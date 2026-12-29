from pathlib import Path
import pypdfium2 as pdf
for f in (Path.home()/'Downloads').glob('Phase-4-*-Sample.pdf'):
 d=pdf.PdfDocument(f);d.init_forms()
 for i,p in enumerate(d):
  p.render(scale=1).to_pil().save('tmp/page'+str(len(d))+str(i)+'.png')
