import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { blankWorkPermitApplication } from "../../../shared/work-permit-application";
import { contractBindings, packageReview, refreshedWorkerFields, workerContractFields } from "../../../shared/contract-bindings";
import { buildContractData } from "@/lib/contractPack";
import CaseSigning from "@/components/CaseSigning";
import { toAgencyContact } from "@/pages/EditMaidProfile";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const profile = {
  fullName:"Test Worker", referenceCode:"QA19", dateOfBirth:"1999-03-01", nationality:"Myanmar",
  agencyContact:{finNo:"F1234567X", workPermitNo:12345678, passportNo:"TEST123", helperEmail:"helper@example.test",phone:"agency"},
  introduction:{expectedSalary:"",offdayCompensation:0}, salary:700, skillsPreferences:{offDaysPerMonth:4},
};
const maid = workerContractFields(profile);
const employer = {name:"Test Employer", nric:"S1234567A", mobileNumber:"12345678", addressLine1:"Example Avenue"};
const agency = {caseReferenceNumber:"F01",dateOfEmployment:"2028-02-29",serviceFee:"210"};
const source = {maid, employer, agency, familyMembers:[],spouse:{}};
const company = {company_name:"Fictional Agency",short_name:"Test",license_no:"TEST"};

it("retains reviewed private fields when editing and reuses numeric profile values", () => {
  expect(toAgencyContact(profile.agencyContact)).toMatchObject({...profile.agencyContact,workPermitNo:"12345678"});
  expect(contractBindings("F01",maid,employer,agency,company)).toMatchObject({
    FIN:"F1234567X", PASSPORT:"TEST123", WORK_PERMIT:"12345678", SALARY:"700", REST_DAYS:"4",
    COMPENSATION:"0", START_DATE:"29/02/2028", HELPER_PHONE:"", EMPLOYER_PHONE:"12345678", SERVICE_FEE:"210",
  });
  expect(contractBindings("F01",maid,employer,{dateOfEmployment:"2027-02-29"},company).START_DATE).toBe("");
});

it("refreshes corrected identifiers while retaining the agreed salary and rest days", () => {
  const next = refreshedWorkerFields({...profile, agencyContact:{passportNo:"NEW123"}}, {...maid,salary:"850",numberOfOffDays:"5"});
  expect(next).toMatchObject({passportNo:"NEW123", finNo:"", salary:"850",numberOfOffDays:"5"});
  expect(workerContractFields({})).toMatchObject({salary:"",numberOfOffDays:"",compensationNoOffday:""});
});

it("uses the current case across linked reviews without mutating the saved WP or mixing identities", () => {
  const wp = {...blankWorkPermitApplication(1),id:"fixture",createdAt:"",updatedAt:""};
  wp.maid.fullName = maid.name;
  wp.employer.fullName = employer.name;
  wp.fillablePdfValues = {Salary:"600",Address:"Old street", "Employer Citizen":true};
  wp.supportingForms = {values:{salary:"500",fee:"99",address:"Older street"},savedAt:{}};
  const first = buildContractData(source,company,[],wp);
  expect(first.values).toMatchObject({salary:"700",fee:"210",address:"Example Avenue",agency:"Fictional Agency"});
  expect(first.data.fillablePdfValues).toMatchObject({Salary:"700",Address:"Example Avenue","Employer Citizen":true});
  expect(wp.fillablePdfValues.Salary).toBe("600");
  expect(buildContractData({...source,maid:{...maid,salary:"800"}},company,[],wp).values.salary).toBe("800");
  expect(buildContractData({...source,maid:{...maid,salary:"ambiguous"}},company,[],wp).values.salary).toBe("");
  wp.fillablePdfValues.Passport="OTHER123";
  expect(()=>buildContractData(source,company,[],wp)).toThrow(/Passport/);
});

const templates = ["Agreement","Schedule"].map((template_key,i)=>({
  id:String(i),template_key,version:1,reusable:true,fields:[
    {required:true,dataBinding:"SALARY" as const},
    {required:i===0,dataBinding:"WORK_PERMIT" as const},
    {required:true,signerRole:"HELPER"},
  ],
}));
it("groups shared fields and only flags the documents that require missing values",()=>{
  const rows = packageReview(templates,{SALARY:"700"});
  expect(rows).toHaveLength(2);
  expect([...rows[0].documents]).toEqual(["Agreement","Schedule"]);
  expect([...rows[1].missingFor]).toEqual(["Agreement"]);
  expect(packageReview(templates.slice(1),{SALARY:"700"})[1].missingFor.size).toBe(0);
});

it("asks once for a missing term and submits both templates against the same saved revision", async()=>{
  const onComplete = vi.fn();
  const generated:string[]=[];
  let salary="";
  vi.stubGlobal("fetch",async (url:string,init:RequestInit)=>{
    if(url.endsWith("/generate")){
      generated.push(JSON.parse(String(init.body)).reviewedHash);
      return Response.json({document:{url}});
    }
    return Response.json({templates,sessions:[],review:{hash:"revision2",values:{SALARY:salary,WORK_PERMIT:"12345678"}}});
  });
  const view = (dirty:boolean) => <CaseSigning reference="F01" files={[]} selected={[]} employer={employer.name}
    worker={maid.name} representative="" source={{...source,maid:{...maid,salary}}} dirty={dirty} onComplete={onComplete}/>;
  const {rerender}=render(view(false));
  fireEvent.click(await screen.findByText("Select all approved templates"));
  expect(screen.getByText(/Required by Agreement, Schedule/)).toBeTruthy();
  expect(screen.getByText("Generate selected (2)")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Monthly salary"),{target:{value:"710"}});
  expect(onComplete).toHaveBeenCalledWith("SALARY","710");
  salary="710";
  rerender(view(true));
  rerender(view(false));
  await screen.findByText("710");
  fireEvent.click(screen.getByText("Generate selected (2)"));
  await waitFor(()=>expect(generated).toEqual(["revision2","revision2"]));
});
