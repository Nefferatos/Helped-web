import { describe, expect, it, vi } from "vitest";
import { docs, list, originalList, pages } from "@/lib/fdwReview";
import { readSupporting } from "@/lib/supportingImport";

const mock = vi.hoisted(() => ({ getDocument: vi.fn() }));
vi.mock("pdfjs-dist", () => ({ getDocument: mock.getDocument, GlobalWorkerOptions: {} }));

function prepare(id: number, annotations?: object[], fields = list) {
  const form = pages.filter(p => p.n === id);
  const destroy = vi.fn();
  mock.getDocument.mockReturnValue({
    destroy,
    promise: Promise.resolve({
      numPages: form.length,
      getPage: async (i: number) => {
        const page = form[i-1];
        return {
          getViewport: () => ({ width: page.w, height: page.h, convertToViewportRectangle: (r: number[]) => r }),
          getTextContent: async () => ({ items: [] }),
          getAnnotations: async () => annotations ?? fields(page).map(f => ({
            subtype: "Widget", fieldName: f.k, fieldValue: f.box ? "Yes" : "Example",
            rect: [f.x, f.y + f.h, f.x + f.w, f.y]
          }))
        };
      }
    })
  });
  return destroy;
}

const file = { name: "renamed.pdf", size: 11001798, arrayBuffer: async () => new ArrayBuffer(0) } as File;
describe("supporting PDF import", () => {
  it.each([4,10,11])("still reads archived editable form %i at its old positions",async id=>{
    prepare(id,undefined,originalList);
    const result=await readSupporting(file);
    expect(result?.documentId).toBe(id);
    expect(result?.values.worker).toBe("Example");
  });
  it.each(Object.keys(docs).map(Number))("recognizes the editable fields for form %i", async id => {
    const destroy = prepare(id);
    const result = await readSupporting(file);
    expect(result?.documentId).toBe(id);
    expect(Object.keys(result!.values).length).toBeGreaterThan(0);
    expect(destroy).toHaveBeenCalledOnce();
  });
  it("ignores unrelated annotations and signed regions on a Quit Warning", async () => {
    const text = (x:number, y:number, str:string) => ({ subtype:"FreeText", rect:[x,y+11,x+60,y], contentsObj:{str} });
    prepare(11,[text(107,193,"Worker"),text(290,194,"Example"),text(297,208,"Employer"),text(132,224,"Address"),text(190,537,"Signature")]);
    expect((await readSupporting(file))?.values).toEqual({worker:"Worker",wp:"Example",employer:"Employer",address:"Address"});
  });
  it("leaves unmatched files for the WP importer", async () => {
    prepare(11,[]);
    expect(await readSupporting(file)).toBeNull();
  });
});
