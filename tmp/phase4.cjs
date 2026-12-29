const lib=require('../frontend/node_modules/pdf-lib'),{PDFDocument,PDFName,PDFObjectCopier,PDFImage,StandardFonts,rgb}=lib,fs=require('fs'),dir=process.env.USERPROFILE+'/Downloads/';
const ink=rgb(.075,.18,.29),teal=rgb(.015,.4,.4),mist=rgb(.933,.966,.976),line=rgb(.62,.74,.8),white=rgb(1,1,1);
let doc,p,form,normal,bold,src,copy;
async function init(start){
doc=await PDFDocument.create();form=doc.getForm();normal=await doc.embedFont(StandardFonts.Helvetica);bold=await doc.embedFont(StandardFonts.HelveticaBold);
src=await PDFDocument.load(fs.readFileSync(dir+fs.readdirSync(dir).find(s=>s.startsWith(start))));copy=PDFObjectCopier.for(src.context,doc.context);
}
function art(id,x,t,w,h){let obj=src.getPage(0).node.Resources().lookup(PDFName.of('XObject')).get(PDFName.of(id));let ref=copy.copy(obj);p.pushOperators(lib.pushGraphicsState(),lib.concatTransformationMatrix(w,0,0,h,x,842-t-h),lib.drawObject(p.node.newXObject("Art",ref)),lib.popGraphicsState())}
function tx(s,x,t,size=9,b=false,color=ink){let font=b?bold:normal;if(font.widthOfTextAtSize(s,size)+x>591)throw Error(s);p.drawText(s,{x,y:842-t-size,size,font,color})}
function box(x,t,w,h,color){p.drawRectangle({x,y:842-t-h,width:w,height:h,color})}
function page(title,sub,num,logo=false){
p=doc.addPage([595,842]);box(32,24,531,3,teal);tx('AT THE AGENCY    /    EA LICENCE 25C3114',32,36,9,true,teal);
tx('APPROVAL SAMPLE',logo?400:465,36,8,true,teal);if(logo)art('X4',513,32,46,52);
tx(title,32,51,20,true);tx(sub,32,80,9);
box(32,797,531,1,line);tx('CONFIDENTIAL     /     DESIGN REVIEW ONLY     /     NOT FOR SIGNING OR SUBMISSION',32,807,7.6,true,teal);tx(num,526,806,9,true)
}
function band(s,y,x=32,w=531){box(x,y,w,21,ink);tx(s,x+8,y+5,9,true,white)}
function field(n,x,t,w,h=20,opts=null){
let f=opts?form.createDropdown(n):form.createTextField(n);
if(opts){f.addOptions(['',...opts]);f.select('')}else if(h>=32)f.enableMultiline();
f.addToPage(p,{x,y:842-t-h,width:w,height:h,font:normal,borderWidth:.55,borderColor:line,backgroundColor:mist,textColor:ink});
f.setFontSize(opts?9:0);return f}
function label(n,s,x,t,w,opts,h=20){tx(s,x,t,8.6,true);if(opts)tx("LIST",x+w-18,t+1,6.5,true,teal);field(n,x,t+13,w,h,opts)}
function row(y,items){let x=32;for(const [n,s,w,o,h] of items){label(n,s,x,y,w,o,h);x+=w+10}if(x>574)throw Error('width '+x)}
function check(name,s,x,y){let f=form.createCheckBox(name);f.addToPage(p,{x,y:842-y-12,width:12,height:12,borderWidth:.8,borderColor:teal,backgroundColor:mist,textColor:ink});tx(s,x+19,y,9)}
async function save(name){form.updateFieldAppearances(normal);for(const f of form.getFields())if(f instanceof lib.PDFTextField) f.setFontSize(0);let bytes=await doc.save({updateFieldAppearances:false});fs.writeFileSync(dir+name+'.pdf',bytes);console.log(name,bytes.length,form.getFields().length)}
(async()=>{
await init('1. Draft for WP Application 2026 - Mandira');
page('Work Permit Application  /  Draft','Employer and household details     |     Use DD/MM/YYYY for all dates. Choose an option in each list.','1 / 2');
for(let i=0;i<2;i++){
let x=32+i*271,k=i?'spouse':'employer';
band(i?'02    Spouse, if applicable':'01    Employer',105,x,260);
let a=(s,l,y,w=260,o=null,dx=0,h=20)=>label(k+'.'+s,l,x+dx,y,w,o,h);
a('name','Full name as shown on identification',137,260,null,0,35);
a('sex','Sex',195,94,['Male','Female']);a('dob','Date of birth',195,156,null,104);
a('id','NRIC / FIN',237,126);a('nationality','Nationality',237,124,null,136);
a('residency','Residential status',279,147,['Singapore citizen','Permanent resident','Employment pass','Other']);a('residencyOther','If other, specify',279,103,null,157);
a('passport','Passport number',321,147);a('expiry','Passport expiry',321,103,null,157);
a('phone','Mobile number',363,126);a('homePhone','Home telephone',363,124,null,136);
a('email','Email address',405);
a('company','Occupation and company',447,260,null,0,34);
a('incomeProof','Income evidence',504,147,['Notice of assessment','Declaration','Company letter','Other']);a('evidenceOther','If other, specify',504,103,null,157);
a('year','Assessment year',546,100);a('income','Annual income (SGD)',546,150,null,110);
}
band('03    Residence',600);
row(635,[['home.address','Residential address, including unit and postal code',531,null,43]]);
row(704,[['home.type','Type of residence',201,['HDB','Condominium','Terrace','Bungalow']],['home.hdb','HDB flat type, if applicable',180],['home.rooms','Number of rooms',130]]);
tx('Continue to page 2 for family members, worker details and employer authorisation.',32,763,9,true,teal);
page('Work Permit Application  /  Draft','Family and foreign domestic worker (FDW) details     |     Use DD/MM/YYYY for all dates.','2 / 2');
band('04    Family members, excluding employer and spouse',105);
let cols=[['name','Full name',220],['relationship','Relationship',100],['id','BC / IC / FIN',103],['dob','Date of birth',90]],x=32;
for(const [k,l,w] of cols){tx(l,x,134,8.5,true);for(let j=0;j<4;j++)field('family'+(j+1)+'.'+k,x,148+25*j,w,20);x+=w+6}
tx('Total family members, excluding employer and spouse',32,255,9,true);field('familyCount',280,249,58);
band('05    Application and worker details',281);
row(312,[['application.type','Application type',155,['New maid','Additional maid','Replacement maid']],['worker.transfer','Transfer maid',96,['Yes','No']],['worker.wp','Work permit number',127],['worker.fin','FIN',123]]);
row(354,[['worker.name','Full name as shown on passport',333,null,34],['worker.employer','Employer name',188,null,34]]);
row(411,[['worker.citizenship','Citizenship',128,['Filipino','Myanmar','Indian','Other']],['worker.other','If other, specify',112],['worker.passport','Passport number',142],['worker.expiry','Passport expiry',119]]);
row(453,[['worker.dob','Date of birth',114],['worker.marital','Marital status',128,['Married','Single','Divorced','Separated']],['worker.visit','Visit status',121,['Social visit','WP holder','NIS']],['worker.salary','Monthly salary (SGD)',138]]);
row(495,[['worker.religion','Religion',250,['Buddhist','Christian','Muslim','Hindu']],['worker.education','Education',271,['Primary','Secondary 4','College','University']]]);
band('06    Employer authorisation',548);
row(580,[['authorisation.name','Employer full name',337,null,34],['authorisation.id','NRIC / passport / FIN',184]]);
tx('I authorise At The Agency to submit the online work permit application on my behalf.',32,644,10);
tx("I acknowledge that I am aware of the foreign domestic worker's employment history.",32,660,10);
art('X3',247,695,36,37);art('X4',305,684,58,58);
for(let [x,w,l] of [[32,181,'Employer signature'],[398,165,'Date']]){box(x,742,w,.7,ink);tx(l,x,749,9,true)}
tx('BALAMURUGAN S/O SUBRAMANIAM',231,749,8,true);tx('EA Reg No. R1218275',259,762,8,true);
await save('Phase-4-WP-Draft-Sample');
await init('12. HAND OVER FORM 2026 - Mingma');
page('12   /   FDW Handover Form','Facilitation and handover of a foreign domestic worker (FDW)     |     Dates in DD/MM/YYYY','1 / 1',true);
band('01    Employer and worker information',102);
row(132,[['reference','Reference number',135],['employer.name','Employer full name',386,null,33]]);
row(185,[['employer.address','Employer address, including unit and postal code',531,null,34]]);
row(240,[['worker.name','FDW full name',355,null,32],['worker.passport','Passport number',166]]);
band('02    Facilitation dates',296);
let steps=['WP application','WP approval','BG / INS submission','FDW arrival (ETA)','Medical check-up','Thumbprinting','Document collection'];
steps.forEach((s,i)=>label('step'+(i+1),s,32+(i%4)*135,325+39*Math.floor(i/4),126));
band('03    Confidential application checklist',410,32,261);band('04    Documents handed to employer',410,305,258);
['Applicant and spouse identity card copies',"Children’s birth certificate copies",'Latest assessment notices for applicant and spouse','Applicant’s birth certificate, if applicable'].forEach((s,i)=>check('documents'+i,s,32,441+i*20));
tx('For foreign employers',32,521,9,true,teal);
['Passport copies for applicant, spouse and children','Employment / dependant pass copies for family','Applicant’s latest notice of assessment','Company letter for first-time employer in Singapore','Tenancy agreement'].forEach((s,i)=>check('foreign'+i,s,32,541+i*20+(i===4?13:0)));
tx('Include job title, start date and monthly salary.',51,615,8);
tx('Document',305,440,8.5,true);tx('Date',419,440,8.5,true);tx('Signature',500,440,8.5,true);
['Medical report (copy)','Service contract','Employment contract','FDW passport','Work permit','Bank guarantee','Insurance'].forEach((s,i)=>{let y=456+i*27;tx(s,305,y+4,9);field('receipt'+(i+1)+'.date',417,y,74,19);box(499,y+19,64,.5,line)});
band('05    Employer acknowledgement',655);
row(682,[['employer.id','Employer NRIC / passport number',225],['handover.date','Effective date',122]]);
tx('I confirm that I selected the FDW identified above and take custody of',32,725,9);
tx('and responsibility for her from the effective date shown above.',32,738,9);
box(32,773,338,.7,ink);tx('Employer signature and name',32,779,8.5,true);
art('X2',447,708,51,50);tx('Agency signature',437,764,8.5,true);
await save('Phase-4-Handover-12-Sample')
})()


