import {afterEach,describe,expect,it,vi} from "vitest";
import {blankWorkPermitApplication} from "../../../shared/work-permit-application";
import {contractFromPermit, confirmPermitNames,uploadPermitForms,wpCategory} from "@/lib/contractPermit";

afterEach(()=>{vi.restoreAllMocks()});
describe("Contract WP forms",()=>{
  it("maps fillable draft fields and leaves compound pay for manual review",()=>{
    const source={...blankWorkPermitApplication(1),id:"example",createdAt:"",updatedAt:"",
      fillablePdfValues:{"Employer mobile":"12345678","Employer ID":"EXAMPLE","Employer birth date":"17/04/1980","WP number":"WP123",Passport:"TEST",Salary:"750 plus allowances",Myanmar:true}};
    const result=contractFromPermit(source);
    expect(result.maid).toMatchObject({nationality:"Myanmar",salary:"",workPermitNo:"WP123",passportNo:"TEST"});
    expect(result.employer).toMatchObject({dateOfBirthDay:"17",dateOfBirthMonth:"04",dateOfBirthYear:"1980",mobileNumber:"12345678",nric:"EXAMPLE"});
    expect(result.agency).not.toHaveProperty("caseReferenceNumber");
  });
  it("accepts matching names but lets staff cancel mismatches",()=>{
    const confirm=vi.spyOn(window,"confirm").mockReturnValue(false);
    const contract={worker:"Demo Worker",employer:"Demo Employer"};
    expect(confirmPermitNames(contract,"demo  worker","demo employer")).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(confirmPermitNames(contract,"Another Worker","Demo Employer")).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
  });
  it("rejects partial uploads before adding documents to signing selection",async()=>{
    const files=["one.pdf","two.pdf"].map(name=>new File(["%PDF-"],name,{type:"application/pdf"}));
    const upload=vi.spyOn(globalThis,"fetch").mockResolvedValue(Response.json({files:[{name:"one.pdf",url:"private",category:wpCategory}]}));
    await expect(uploadPermitForms(files,"DEMO")).rejects.toThrow("Could not attach");
    expect(upload.mock.calls[0][0]).toBe("/api/employer-files");
    const body=upload.mock.calls[0][1]?.body as FormData;
    expect(body.getAll("files")).toHaveLength(2);
    expect(body.get("refCode")).toBe("DEMO");
  });
});
