import { Download, Eye, Printer } from "lucide-react";

export const compactRow = "flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5";
export const compactTitle = "min-w-0 flex-[1_1_12rem] [overflow-wrap:anywhere] text-left text-[14px] leading-5 text-slate-700 hover:underline";
const action = "inline-flex min-h-8 shrink-0 items-center gap-1 rounded border bg-white px-2 py-1 text-[12px] font-semibold disabled:opacity-50 ";
const standard = action + "border-slate-200 text-slate-700 hover:bg-slate-50";

type Props = {
  label: string;
  disabled?: boolean;
  view: () => void;
  edit?: () => void;
  download: () => void;
  print: () => void;
};

export function ContractPdfActions({ label, disabled, view, edit, download, print }: Props) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-wrap items-center gap-2">
      <button type="button" disabled={disabled} onClick={view} className={action + "border-sky-200 text-gray-900 hover:bg-sky-50"}>
        <Eye className="h-3.5 w-3.5" />View
      </button>
      {edit && (
        <button type="button" disabled={disabled} aria-label={"Edit Fillable " + label} onClick={edit} className={action + "border-teal-200 text-teal-800 hover:bg-teal-50"}>
          Edit Fillable
        </button>
      )}
      <button type="button" disabled={disabled} onClick={download} className={standard}>
        <Download className="h-3.5 w-3.5" />Download
      </button>
      <button type="button" disabled={disabled} onClick={print} className={standard}>
        <Printer className="h-3.5 w-3.5" />Print
      </button>
    </div>
  );
}
