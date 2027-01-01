import { fireEvent, render, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ContractPdfActions } from "@/components/ContractPdfActions";

it("keeps PDF actions on the correct form and hides editing when unavailable", () => {
  const handlers = () => ({ view: vi.fn(), edit: vi.fn(), download: vi.fn(), print: vi.fn() });
  const generated = handlers();
  const saved = handlers();
  const screen = render(<>
    <ContractPdfActions label="Pricing schedule" {...generated} />
    <ContractPdfActions label="Original.pdf" {...saved} edit={undefined} />
  </>);
  const row = (name: string) => within(screen.getByRole("group", { name }));
  const buttons = row("Pricing schedule").getAllByRole("button");
  expect(buttons.map(button => button.textContent)).toEqual(["View", "Edit Fillable", "Download", "Print"]);
  buttons.forEach(button => fireEvent.click(button));
  Object.values(generated).forEach(fn => expect(fn).toHaveBeenCalledOnce());
  Object.values(saved).forEach(fn => expect(fn).not.toHaveBeenCalled());
  expect(row("Original.pdf").queryByText("Edit Fillable")).toBeNull();
});
