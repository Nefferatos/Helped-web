import {afterEach,describe,expect,it,vi} from "vitest";
import {reviewCategory,reviewFileName,reviewCategories} from "@/lib/contractPermit";
import {blankWorkPermitApplication} from "../../../shared/work-permit-application";
import {contractFromPermit, confirmPermitNames,uploadPermitForms,wpCategory,mappedWpDraft,permitPay} from "@/lib/contractPermit";

afterEach(()=>{vi.restoreAllMocks()});
describe("Contract WP forms",()=>{
  it("places all 12 numbered review files in separate rows and preserves manual categories", () => {
    expect(Object.keys(reviewCategories)).toHaveLength(12);
    expect(new Set(Object.values(reviewCategories)).size).toBe(12);
    const service = reviewFileName(3,"Service agreement");
    expect(reviewCategory(wpCategory,service)).toBe("Standard Contract Between Employer & Employment Agency");
    expect(reviewCategory(wpCategory,"Review 7 - Standard employment contract.pdf")).toBe("Standard Contract Between Maid and Employer");
    expect(reviewCategory(wpCategory,"Review 4 - Pricing schedule.pdf")).toBe("Pricing schedule");
    expect(reviewCategory("Official Receipt",service)).toBe("Official Receipt");
    expect(reviewCategory(wpCategory,"Other upload.pdf")).toBe(wpCategory);
    expect(reviewCategory(wpCategory,"Review 5 - Unknown.pdf")).toBe(wpCategory);
  });
  it("maps annotated WP fields separately and leaves incomplete credentials and additional pay for review",()=>{
    const result=mappedWpDraft({
      "Maid name":"Example Worker","Maid birth date":"18/03/1999",
      "Employer name":"Example Employer","Employer birth date":"21/08/1971","Employer PR":true,
      "Spouse name":"Example Spouse","Spouse birth date":"22/09/1972",Indian:true,
      "Family 1 Name":"Example Child","Family 1 Birth date":"03/06/2018",
      Passport:"EX123456",Expiry:"25/06/2031","WP number":"0 39",FIN:"M",Salary:"$650 + $75 and 3 off days",
    });
    expect(result.maid).toMatchObject({name:"Example Worker",dateOfBirth:"1999-03-18",nationality:"Indian maid",
      passportNo:"EX123456",passportExpiryDate:"2031-06-25",salary:"650",numberOfOffDays:"3"});
    for(const field of ["workPermitNo","finNo","compensationNoOffday","nameOfReplacement"]) expect(result.maid[field]).toBeUndefined();
    expect(result.employer).toMatchObject({dateOfBirthYear:"1971",residentialStatus:"Singapore Permanent Resident"});
    expect(result.spouse.dateOfBirthYear).toBe("1972");
    expect(result.familyMembers[0].dateOfBirthYear).toBe("2018");
    expect(result.notices.join(" ")).toContain("$75");
    expect(result.agency.caseReferenceNumber).toBeUndefined();
  });
  it("keeps uncertain wages, labels and impossible dates out of the case",()=>{
    expect(permitPay("700 plus allowances").salary).toBe("");
    expect(permitPay("$700 + $100").salary).toBe("");
    expect(permitPay("$700").salary).toBe("700");
    expect(mappedWpDraft({Passport:". Expiry:", "WP number":"(DRAFT)", "Maid birth date":"31/02/1999"}).maid).toEqual({});
  });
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
