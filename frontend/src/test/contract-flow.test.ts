import { inspectSigningSource } from "../../../functions/api/esignature-pdf";
// @vitest-environment node
import { it, expect, vi, afterEach } from "vitest";
import { PDFDocument } from "pdf-lib";
import worker from "../../../functions/api/[[...path]]";
import { IN_PERSON_CONSENT_VERSION } from "../../../shared/in-person-esignature";
import { contractBindings } from "../../../shared/contract-bindings";

afterEach(() => vi.unstubAllGlobals());
it("normalizes prices and maps the saved worker and agency without guessing missing terms", () => {
  const b = contractBindings(
    "F01",
    { salary: "(S$) 700", homeCountryContact: "1234", passportNo: "TEST123", dateOfBirth: "2000-04-02" },
    { name: "Demo" },
    { deposit: "$0", serviceFee: "1,230.20" },
    { contact_phone: "12345678" },
  );
  expect(b).toMatchObject({
    SALARY: "700",
    HELPER_DOB: "02/04/2000",
    DEPOSIT: "0",
    SERVICE_FEE: "1230.20",
    PASSPORT: "TEST123",
    HELPER_PHONE: "1234",
    DURATION: "",
    AGENCY_NAME: "",
    AGENCY_PHONE: "12345678",
  });
});
it("requires independent approval and signs a generated instance through download", async () => {
  const original = await PDFDocument.create();
  const page = original.addPage([600, 800]);
  original.getForm().createTextField("legacy").addToPage(page, { x: 30, y: 60, width: 100, height: 20 });
  const path = "helped-employer-contracts/contracts/agency-1/test.pdf",
    fileUrl = "storage://" + path;
  const files = new Map<string, Uint8Array>([[path, await original.save()]]);
  const names = { EMPLOYER: "Test Employer", HELPER: "Test Worker", AGENCY: "Test Representative" };
  const contract = {
    id: 1,
    refCode: "F01",
    agencyId: 1,
    employer: { name: names.EMPLOYER },
    maid: { name: names.HELPER, salary: "(S$) 700" },
    agency: { caseReferenceNumber: "A123", agencyWitness: names.AGENCY },
    documents: [{ fileName: "Blank.pdf", fileUrl, category: "Test" }],
  };
  let staff = 8;
  const data = () => ({
    agencyAdminSession: {
      token: "fixture-" + staff,
      admin: {
        id: staff,
        agencyId: 1,
        role: "admin",
        username: "staff",
        email: "staff@example.test",
        agencyName: "Test Agency",
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
    },
    employers: [contract],
    companyProfile: { company_name: "Test Agency" },
  });
  const db: Record<string, Record<string, unknown>[]> = {};
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input)),
      p = url.pathname;
    expect(url.hostname).toBe("supabase.test");
    if (p.includes("/bucket")) return Response.json({ public: false, id: "helped-employer-contracts" });
    if (p.includes("/object/")) {
      const key = decodeURIComponent(p.split("/object/")[1]);
      if (init.method === "POST") {
        files.set(key, new Uint8Array(await new Response(init.body).arrayBuffer()));
        return Response.json({});
      }
      const bytes = files.get(key);
      return bytes ? new Response(new Uint8Array(bytes)) : new Response(null, { status: 404 });
    }
    if (p.endsWith("/app_data"))
      return Response.json([{ id: "default", data: data(), updated_at: new Date().toISOString() }]);
    const rows = (db[p.split("/").pop()!] ??= []);
    const filtered = rows.filter((row) =>
      Array.from(url.searchParams).every(([k, v]) => !v.startsWith("eq.") || String(row[k]) === v.slice(3)),
    );
    if (init.method === "POST") {
      const row = { id: crypto.randomUUID(), ...JSON.parse(String(init.body)) };
      rows.push(row);
      return Response.json([row], { status: 201 });
    }
    if (init.method === "PATCH")
      filtered.forEach((row) => Object.assign(row, JSON.parse(String(init.body))));
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? filtered.length);
    return Response.json(filtered.slice(offset, offset + limit));
  });
  const env = {
    STORAGE_BACKEND: "supabase",
    SUPABASE_URL: "https://supabase.test",
    SUPABASE_SERVICE_ROLE_KEY: "fake",
    SUPABASE_USE_NORMALIZED: "false",
    ESIGN_LEGAL_REVIEW_APPROVED: "true",
  } as unknown as Parameters<typeof worker.fetch>[1];
  async function call(route: string, body?: object, status = 200) {
    const r = await worker.fetch(
      new Request("https://helped.test/api/in-person-signing/" + route, {
        method: body ? "POST" : "GET",
        headers: { Authorization: "Bearer fixture-" + staff, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      }),
      env,
      { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as Parameters<
        typeof worker.fetch
      >[2],
    );
    expect(r.status, route + " " + (r.status === status ? "" : await r.clone().text())).toBe(status);
    return r;
  }
  const base = { contractRefCode: "F01" };
  const fields = Object.keys(names).map((signerRole, i) => ({
    type: "SIGNATURE",
    id: "sig" + i,
    label: "Signature",
    pageIndex: 0,
    x: 0.1,
    y: 0.2 * i + 0.1,
    width: 0.3,
    height: 0.06,
    required: true,
    signerRole,
  }));
  const created = await call(
    "templates",
    {
      ...base,
      templateKey: "fixture",
      reusable: true,
      fileUrl,
      fields: [...fields, { ...fields[0], id: "salary", type: "TEXT", dataBinding: "SALARY", y: 0.72 }],
    },
    201,
  );
  const { template } = (await created.json()) as { template: { id: string; status: string } };
  expect(template.status).toBe("PENDING_REVIEW");
  const t = "templates/" + template.id;
  await call(t + "/approve", { blankVerified: true }, 403);
  staff = 9;
  await call(t + "/approve", {}, 400);
  await call(t + "/approve", { blankVerified: true });
  const review = async () => {
    const response = await call("templates?contractRefCode=F01&review=1");
    expect(response.headers.get("cache-control")).toContain("no-store");
    return ((await response.json()) as {review:{hash:string;values:Record<string,string>}}).review;
  };
  const prior = await review();
  expect(prior.values).toEqual({SALARY:"700"});
  contract.maid.salary = "";
  expect((await review()).values.SALARY).toBe("");
  await call(t + "/generate", {...base,reviewedHash:prior.hash},409);
  await call(t + "/generate", base, 400);
  contract.maid.salary = "(S$) 700";
  const { document } = (await (await call(t + "/generate", {...base, reviewedHash:prior.hash}, 201)).json()) as {
    document: { url: string };
  };
  expect(document.url).toContain("/contracts/agency-1/");
  const start = {
    ...base,
    documentStorageRef: document.url,
    templateId: template.id,
    contentReviewConfirmed: true,
    idempotencyKey: crypto.randomUUID(),
  };
  contract.maid.salary = "850";
  await call("sessions", start, 409);
  contract.maid.salary = "(S$) 700";
  await call("sessions", { ...start, documentStorageRef: fileUrl }, 409);
  const { session } = (await (await call("sessions", start, 201)).json()) as { session: { id: string } };
  const replay = (await (await call("sessions", start)).json()) as { session: { id: string } };
  expect(replay.session.id).toBe(session.id);
  expect(db.in_person_signing_sessions).toHaveLength(1);
  const u = "sessions/" + session.id;
  await call(u + "/finalize", {}, 409);
  for (const [signerRole, typedSignature] of Object.entries(names)) {
    const payload = {
      signerRole,
      typedSignature,
      signatureMethod: "TYPED",
      identityChecked: true,
      identityMethod: "PASSPORT",
      consentAccepted: true,
      consentVersion: IN_PERSON_CONSENT_VERSION,
      fieldValues: {},
    };
    await call(u + "/signatures", { ...payload, identityChecked: false }, 400);
    await call(u + "/signatures", payload, 201);
    if (signerRole === "EMPLOYER") {
      const resumed = await (await call("sessions?contractRefCode=F01")).json();
      expect(resumed).toMatchObject({ sessions: [{ id: session.id, status:"IN_PROGRESS" }] });
      await call(u + "/finalize", {}, 409);
    }
  }
  await call(u + "/finalize", {});
  const history = (await (await call("sessions?contractRefCode=F01")).json()) as {
    sessions: { status: string; final_storage_ref: string }[];
  };
  expect(history.sessions[0].status).toBe("COMPLETED");
  const completed = db.in_person_signing_sessions[0];
  completed.agency_id = 2;
  await call(u + "/download", undefined, 404);
  completed.agency_id = 1;
  const doc = await PDFDocument.load(await (await call(u + "/download")).arrayBuffer());
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getForm().getFields()).toHaveLength(0);
  const preserved = await (await call(u + "/download")).arrayBuffer();
  contract.maid.salary="850";
  const corrected = await review();
  const revision = await (await call(t+"/generate",{...base,reviewedHash:corrected.hash},201)).json() as {document:{url:string}};
  expect(revision.document.url).not.toBe(document.url);
  expect(new Uint8Array(await (await call(u+"/download")).arrayBuffer())).toEqual(new Uint8Array(preserved));
  files.set(history.sessions[0].final_storage_ref.replace("storage://", ""), new Uint8Array([1]));
  await call(u + "/download", undefined, 409);
  const rows = db.in_person_signing_sessions;
  for (let i = 0; i < 100; i++) rows.push({ ...rows[0], id: crypto.randomUUID() });
  rows.push({ ...rows[0], id: crypto.randomUUID(), agency_id: 2 });
  const pages = (await (await call("sessions?contractRefCode=F01")).json()) as typeof history;
  expect(pages.sessions).toHaveLength(101);
}, 20000);

it("persists a reviewed hidden profile, checks private storage and verifies the selected worker on contract save", async () => {
  const staff = 9;
  const data = () => ({
    agencyAdminSession: {
      token: "fixture-" + staff,
      admin: {
        id: staff,
        agencyId: 1,
        role: "admin",
        username: "staff",
        email: "staff@example.test",
        agencyName: "Test Agency",
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
    },
    employers: [],
    companyProfile: { company_name: "Test Agency" },
  });
  const env = {
    STORAGE_BACKEND: "supabase",
    SUPABASE_URL: "https://supabase.test",
    SUPABASE_SERVICE_ROLE_KEY: "fake",
    SUPABASE_USE_NORMALIZED: "true",
    ESIGN_LEGAL_REVIEW_APPROVED: "true",
  } as unknown as Parameters<typeof worker.fetch>[1];
  async function call(route: string, body?: object, status = 200) {
    const r = await worker.fetch(
      new Request("https://helped.test/api/" + route, {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: "Bearer fixture-" + staff,
          ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        },
        body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      }),
      env,
      { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as Parameters<
        typeof worker.fetch
      >[2],
    );
    expect(r.status, route + " " + (r.status === status ? "" : await r.clone().text())).toBe(status);
    return r;
  }

  const rows: { payload: Record<string, unknown>; record_id: number }[] = [];
  let privateBucket = true;
  const metadata: Record<string, unknown>[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    expect(url.hostname).toBe("supabase.test");
    const path = url.pathname;
    if (path.endsWith("/helped_agency_admin_sessions")) {
      expect(url.searchParams.get("token")).toBe("eq.fixture-9");
      return Response.json([{payload: data().agencyAdminSession}]);
    }
    if (path.endsWith("/app_data"))
      return Response.json([{ id: "default", data: data(), updated_at: new Date().toISOString() }]);
    if (path.endsWith("/helped_maids")) {
      if (init.method === "POST") {
        expect(new Headers(init.headers).get("prefer")).not.toContain("merge-duplicates");
        const row = JSON.parse(String(init.body));
        rows.push(row);
        return Response.json([row], { status: 201 });
      }
      return Response.json(
        rows.filter((row) =>
          Array.from(url.searchParams).every(
            ([k, v]) => !v.startsWith("eq.") || String(Reflect.get(row, k)) === v.slice(3),
          ),
        ),
      );
    }
    if (path.endsWith("/rpc/save_helped_employer_contract_revision")) {
      const args = JSON.parse(String(init.body));
      expect(args.p_agency_id).toBe(1);
      expect(args.p_payload.agency.documentAutomation.token).toBe(args.p_payload.agency.incompleteDraft ? "draft-qa" : "pending");
      return Response.json({employer:{...args.p_payload,refCode:"TEST"},employmentContract:{refCode:"TEST"}});
    }
    if (path.endsWith("/rpc/save_helped_employer_contract_fast")) {
      const args = JSON.parse(String(init.body));
      expect(args.p_agency_id).toBe(1);
      return Response.json({
        employer: { ...args.p_payload, refCode: "TEST" },
        employmentContract: { refCode: "TEST" },
      });
    }
    if (path.includes("/bucket/")) return Response.json({ public: !privateBucket });
    if (path.includes("/object/")) {
      expect(path).toContain("/maid-biodata/agency-1/");
      return Response.json({});
    }
    if (path.endsWith("/document_metadata")) {
      const [row] = JSON.parse(String(init.body));
      metadata.push(row);
      return Response.json([{ id: "private" }]);
    }
    return Response.json([]);
  });
  const profile = {
    agencyId: 2,
    fullName: "Test Worker",
    referenceCode: "QA321",
    type: "New",
    nationality: "Myanmar",
    dateOfBirth: "1995-01-12",
    placeOfBirth: "",
    height: 0,
    weight: 0,
    religion: "",
    maritalStatus: "",
    numberOfChildren: 0,
    numberOfSiblings: 0,
    homeAddress: "",
    airportRepatriation: "",
    educationLevel: "",
    languageSkills: {},
    skillsPreferences: { offDaysPerMonth: "4" },
    workAreas: {},
    employmentHistory: [],
    introduction: { expectedSalary: "700" },
    agencyContact: { passportNo: "P1234567", workPermitNo: "12345678" },
    isPublic: false,
  };
  await call("maids", profile, 201);
  await call("maids", profile, 409);
  expect(rows).toHaveLength(1);
  expect(rows[0].payload).toMatchObject({
    agencyId: 1,
    isPublic: false,
    agencyContact: profile.agencyContact,
    introduction: profile.introduction,
  });
  const upload = new FormData();
  upload.set(
    "file",
    new File([new Uint8Array(await (await PDFDocument.create()).save())], "fictional.pdf", {
      type: "application/pdf",
    }),
  );
  await call("maids/QA321/private-biodata", upload, 201);
  expect(metadata[0]).toMatchObject({
    agency_id: 1,
    entity_id: "QA321",
    employer_visible: false,
    category: "biodata_source",
  });
  privateBucket = false;
  await call("maids/QA321/private-biodata", upload, 500);
  expect(metadata).toHaveLength(1);
  const deniedMedia = async () =>
    worker.fetch(
      new Request("https://helped.test/api/maids/QA321/photo-gallery", {
        method: "PUT",
        headers: { Authorization: "Bearer fixture-9", "Content-Type": "application/json" },
        body: JSON.stringify({ photoDataUrls: [], publishWithPhoto: true }),
      }),
      env,
      { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as Parameters<
        typeof worker.fetch
      >[2],
    );
  Reflect.set(rows[0], "agency_id", 2);
  expect((await deniedMedia()).status).toBe(404);
  await call("maids/QA321/private-biodata", upload, 404);
  Reflect.set(rows[0], "agency_id", 1);
  const payload = {
    maid: { referenceCode: "QA321", maidId: rows[0].record_id, name: profile.fullName },
    employer: { name: "Test Employer" },
    agency: { caseReferenceNumber: "TEST" },
  };
  await call("employers", { ...payload, maid: { ...payload.maid, maidId: 99 } }, 409);
  await call("employers", payload, 200);
  const draft = {token:"pending",previous:"",enabled:[7],entries:{7:{file:{url:"storage://helped-employer-contracts/contracts/agency-2/private.pdf"}}}};
  const automatic={...payload,agency:{...payload.agency,documentAutomation:draft}};
  await call("employers",automatic,403);
  draft.entries[7].file.url="storage://helped-employer-contracts/contracts/agency-1/private.pdf";
  await call("employers",automatic,200);
  const empty = {maid:{},employer:{name:""},agency:{caseReferenceNumber:"DRAFT-QA",contractDate:"2027-01-01",
    documentAutomation:{token:"draft-qa", previous:"",entries:{},enabled:[]}}};
  await call("employers",empty,400);
  await call("employers",{...empty,agency:{...empty.agency,incompleteDraft:true,contractDate:""}},400);
  await call("employers",{...empty,agency:{...empty.agency,incompleteDraft:true}},200);
}, 20000);

it("blocks populated PDFs from the reusable blank library", async () => {
  const pdf = await PDFDocument.create();
  const field = pdf.getForm().createTextField("name");
  field.addToPage(pdf.addPage());
  field.setText("Fictional record");
  const bytes = await pdf.save();
  expect((await inspectSigningSource(new Uint8Array(bytes), true)).error).toContain("filled fields");
  expect((await inspectSigningSource(new Uint8Array(bytes), false)).error).toBe("");
});
