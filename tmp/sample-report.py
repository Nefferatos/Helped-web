from pathlib import Path
import os,json
folder=Path(os.environ['LOCALAPPDATA'])/'RinzinBestMaid'
slim=json.loads((folder/'reference-audit.json').read_text())
script=Path("tmp/report-other.py").read_text(encoding="utf-8-sig")
script=script.replace('contract-audit.json','sample-audit.json').replace(' other contracts. Dichen',' sampled contracts. Dichen').replace('Maid list compares all contracts, including 03149. Name alone cannot confirm identity.', 'The case list covers all other contracts. Field counts cover the sample only.').replace('No match means neither an exact reference nor an exact name matched.', 'A blank worker name needs review even if the case has a valid number.')
script=script[:script.index("sheet('Maid list'")]+"""checked={r['ref'] for r in rows}
sheet('Case list',['Contract ref','Case ref','Updated','Worker name','Employer name','Fees checked'],[18,18,18,20,20,20],([r['ref'],r['case'],r['updated'],'Present' if r['worker'] else 'Missing','Present' if r['employer'] else 'Missing','Yes' if r['ref'] in checked else 'Not sampled'] for r in slim if r['ref']!='03149'))
"""+script[script.index("out=Path.home()"):]
exec(script)
