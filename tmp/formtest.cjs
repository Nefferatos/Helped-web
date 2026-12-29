const {PDFDocument}=require("../frontend/node_modules/pdf-lib"),fs=require("fs"),dir=process.env.USERPROFILE+"/Downloads/",assert=require("assert");
(async()=>{for(let file of fs.readdirSync(dir).filter(f=>/^Phase-4-.*Sample.pdf$/.test(f))){
let doc=await PDFDocument.load(fs.readFileSync(dir+file)),form=doc.getForm(),wp=file.includes('WP'),name='Alexandra Maria Bernadette Lim Elizabeth Example Long Family Name';
let n=form.getTextField('employer.name');console.log(file,n.acroField.getDefaultAppearance(),form.getTextField('worker.passport').acroField.getDefaultAppearance());n.setText(name);
if(wp)form.getDropdown("employer.sex").select("Female");else form.getCheckBox("documents0").check();
const bytes=await doc.save();let f=(await PDFDocument.load(bytes)).getForm();assert.equal(f.getTextField('employer.name').getText(),name);if(wp)assert.equal(f.getDropdown("employer.sex").getSelected()[0],"Female");else assert(f.getCheckBox("documents0").isChecked());console.log("Passed");fs.writeFileSync("tmp/test"+wp+".pdf",bytes)
}})()
