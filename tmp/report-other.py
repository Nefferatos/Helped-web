from pathlib import Path
import os,json
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as col
from openpyxl.worksheet.table import Table,TableStyleInfo
a=json.loads((Path(os.environ['LOCALAPPDATA'])/'RinzinBestMaid'/'contract-audit.json').read_text())
wb=Workbook();wb.remove(wb.active)
def sheet(title,headers,widths,rows):
 s=wb.create_sheet(title);s.append(headers)
 for r in rows:
  s.append(r)
  for c in s[s.max_row]:
   if c.data_type=='f':c.data_type='s'
   if c.value in ('Blank','Check','No match','None','Name only','Missing'):
    c.font=Font(color='9A4E13');c.fill=PatternFill('solid',fgColor='FFF0D9')
   if c.value=='Present':c.font=Font(color='006747')
 for i,w in enumerate(widths,1):s.column_dimensions[col(i)].width=w
 s.freeze_panes='C2' if title=='Contracts' else 'B2'
 s.sheet_view.showGridLines=False
 for c in s[1]:c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor='133852')
 s.row_dimensions[1].height=25
 s.auto_filter.ref=s.dimensions
 return s
summary=a['summary']
names=['Employer ID','Passport','Work permit','Salary','Service fee','Placement fee','Deposit','Balance fee','Insurance','Medical','Transport','Documentation','SIP fee']
s=sheet('Field counts',['Contract field','Blank','Check format','Present'],[29,18,20,18],[[k,*v] for k,v in zip(names,summary['status'].values())])
for j,txt in enumerate(['Rinzin Agency   /   Contract audit   /   30 December 2026',str(len(a['other']))+' other contracts. Dichen’s contract 03149 is excluded.', 'Blank means no saved value. Check format means the autofill parser rejected it.', 'Present means the format passed. Accuracy and applicability still require review.', 'Amounts may be optional. Zero counts as present. No fees were calculated.', 'Pricing PDF checks attachment names and categories only, not file contents.', 'Maid list compares all contracts, including 03149. Name alone cannot confirm identity.', 'No match means neither an exact reference nor an exact name matched.', 'No record changes were made.'],17):
 s.merge_cells(start_row=j,end_row=j,start_column=1,end_column=4);c=s.cell(j,1,txt);c.font=Font(bold=j==17,color='105767',size=11);s.row_dimensions[j].height=24
rows=sorted(a['other'],key=lambda r:r.get('updated') or '',reverse=True)
sheet('Contracts',['Contract ref','Case ref','Updated','Worker name','Employer name','WP draft link','Invoice match','Pricing PDF by name',*names],[17,20,16,18,19,18,19,26]+[21]*len(names),([r['ref'],r['case'] or 'Missing',r.get('updated'),'Present' if r['worker'] else 'Missing','Present' if r['employer'] else 'Missing',r['link'],'Yes' if r['inv'] else 'None','Detected' if r['pricing'] else 'Not detected',*r['statuses']] for r in rows))
sheet('Maid list',['Maid reference','Visibility','Contract match'],[30,17,28],([r['ref'],'Public' if r['public'] else 'Hidden',r['status']] for r in a['related']))
out=Path.home()/'Downloads'/'Rinzin-Contract-Audit-2026-12-30.xlsx';wb.save(out)
print(out,wb['Contracts'].max_row)
