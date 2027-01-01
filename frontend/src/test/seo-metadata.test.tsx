import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import SeoMetadata from "@/components/SeoMetadata";

afterEach(cleanup);

describe("SEO metadata", () => {
  it("uses search-results metadata instead of the not-found fallback", async () => {
    render(
      <MemoryRouter initialEntries={["/search-maids/results?filters=%7B%7D"]}>
        <SeoMetadata />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe(
        "Search Domestic Helper Profiles | AT The Agency Singapore",
      );
    });
  });

  it("indexes the helper hiring guide with a canonical public URL", async () => {
    render(
      <MemoryRouter initialEntries={["/maid-hiring-guide"]}>
        <SeoMetadata />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe(
        "Domestic Helper Hiring Guide Singapore | AT The Agency",
      );
    });
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("index, follow");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href"))
      .toBe("https://rinzinagency.com/maid-hiring-guide/");
  });
});
