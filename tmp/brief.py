from docx import Document
from docx.shared import Pt,Mm,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pathlib import Path
from html import escape
out=Path.home()/'Downloads'/'Rinzin-BestMaid-Briefing'
pages=[
('BestMaid to Rinzin Maid List','Staff can maintain biodata in BestMaid and review proposed changes in one report. Once approved, a nightly run can update Rinzin without staff retyping each profile.',[
('Decision requested','Approve a supervised preview using the agency accounts. Keep automatic updates off until staff verify the results and approve a live import.'),
('How the nightly check works',[
('01   Read','The tool opens the agency’s public listings in BestMaid and reads each linked profile across the listing pages.'),
('02   Match','It checks both public and hidden Rinzin records by agency and reference code, then verifies the name and date of birth.'),
('03   Review','The report identifies new profiles, proposed field changes, unchanged records and cases that need staff review.')]),
('What staff would see after updates are enabled',[
('New profile','Rinzin creates a hidden record. Staff check the details and decide when to publish it.'),
('Existing profile','A change such as a revised English rating can update the matching record. Its visibility and existing photos stay the same.'),
('Unclear match','Duplicate references and identity mismatches go to review. A profile disappearing from BestMaid does not delete or hide it on Rinzin.')]),
('Current status','All six automated tests passed. The Windows task is set to preview at midnight Singapore time. Live sign-in, listing coverage and production updates still need verification.')]),
('Live trial and approval','The first trial should answer two questions. Did the tool find every expected profile, and would it change only the intended records?',[
('What testing established','In a simulated two-page Chrome test, the tool created two hidden records, skipped a repeat import and applied a same-day language edit. It preserved an existing photo and flagged conflicting edits. These results came from test data.'),
('What transfers',[
('Biodata','Identity, nationality, physical details, education, languages, off-days and public introduction. Employment history transfers when the table is recognized and safe to merge.'),
('Photographs','Only a matching portrait on the listing and profile qualifies. The tool can fill a missing photo on a hidden profile. It skips repeated images and keeps watermarks intact.'),
('Manual checks','Restricted introductions, private history, home address and icon-only answers stay out. Verify missing child and sibling counts because the website defaults them to zero.')]),
('Recommended sign-off steps',[
('1   Preview','Confirm permission to automate access and transfer photos. Sign in to both sites, confirm the destination agency and compare the report count with BestMaid.'),
('2   Verify','Review every proposed change before the first live run. BestMaid values can overwrite matched fields, including on public profiles. Avoid simultaneous edits.'),
('3   Approve','After approval, run one import and check both lists. Repeat the preview to confirm no duplicates or unexpected changes. Then decide whether to enable nightly updates.')]),
('Operating requirement','The Windows PC must be available with the user signed in and both website sessions valid. Assign a staff member to check the report and renew expired logins.')])]
d=Document();s=d.sections[0];s.page_width=Mm(210);s.page_height=Mm(297);s.left_margin=s.right_margin=Mm(18);s.top_margin=s.bottom_margin=Mm(16)
navy='122D48';teal='006C67';ink='293F52'
def para(p,t,size=10.5,color=ink,bold=False,before=0,after=4):
 f=p.paragraph_format;f.space_before=Pt(before);f.space_after=Pt(after);f.line_spacing=1.12
 r=p.add_run(t);r.font.name='Calibri';r.font.size=Pt(size);r.font.bold=bold;r.font.color.rgb=RGBColor.from_string(color)
h="""<!doctype html><meta charset=utf-8><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:10.6pt/1.4 Arial;color:#293f52}section{height:297mm;position:relative;padding:16mm 17mm;break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;font:bold 9pt Arial;letter-spacing:1.1px;color:#006c67;border-top:3px solid;padding-top:10px}h1,h2,b{color:#122d48}h1{font-size:26pt;letter-spacing:-1px;margin:20px 0 6px}aside{font-size:12pt;line-height:1.42}h2{font-size:14pt;margin:18px 0 7px}article{display:grid;grid-template-columns:26% 1fr;padding:9px 10px;border-bottom:1px solid #d6e2e7}article:nth-child(odd){background:#f3f7f9}b{color:#006c67}div{margin-top:17px;background:#e4f4f1;padding:12px 16px;border-left:4px solid #00756d}div h2{margin:0 0 3px;font-size:12pt}footer{position:absolute;bottom:12mm;left:17mm;right:17mm;border-top:1px solid #aec5ca;font-size:8pt}</style>"""
for i,(title,intro,blocks) in enumerate(pages,1):
 p=d.add_paragraph();p.paragraph_format.page_break_before=i==2
 para(p,'RINZIN AGENCY     /     MANAGEMENT BRIEF                                        29 DEC 2026     •     0'+str(i),9,teal,True,0,10)
 para(d.add_paragraph(),title,24,navy,True);para(d.add_paragraph(),intro,12)
 h+=f'<section><header>RINZIN AGENCY &nbsp; / &nbsp; MANAGEMENT BRIEF<span>29 DEC 2026</span></header><main><h1>{title}</h1><aside>{intro}</aside>'
 for label,body in blocks:
  para(d.add_paragraph(),label,14,navy,True,9,4)
  if isinstance(body,str):
   para(d.add_paragraph(),body);h+=f'<div><h2>{label}</h2>{body}</div>'
  else:
   h+=f'<h2>{label}</h2>';tab=d.add_table(rows=0,cols=2);tab.autofit=False;tab.columns[0].width=Mm(44);tab.columns[1].width=Mm(130)
   for j,(k,v) in enumerate(body):
    h+=f'<article><b>{k}</b><span>{v}</span></article>'
    for z,c in enumerate(tab.add_row().cells):
     shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'EFF5F6' if j%2==0 else 'FAFBFC');c._tc.get_or_add_tcPr().append(shade)
     para(c.paragraphs[0],[k,v][z],10.5,[teal,ink][z],z==0,5,5)
 h+=f'</main><footer>INTERNAL USE &nbsp; / &nbsp; MAID LIST AUTOMATION<span>0{i} &nbsp; / &nbsp; 02</span></footer></section>'
d.save(out.with_suffix('.docx'));Path('tmp/brief.html').write_text(h,encoding='utf8')
