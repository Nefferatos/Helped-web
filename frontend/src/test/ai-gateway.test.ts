import { describe, expect, it } from "vitest";
import { selectAiGatewayUrl } from "../../../shared/aiGateway";

describe("selectAiGatewayUrl", () => {
  it("prefers the Command Center webhook over channel-specific gateways", () => {
    expect(selectAiGatewayUrl(" https://command-center.example/hook ", ["https://dedicated.example/hook"]))
      .toBe("https://command-center.example/hook");
  });

  it("falls back to the first configured channel gateway", () => {
    expect(selectAiGatewayUrl(" ", [undefined, " https://dedicated.example/hook ", "https://legacy.example/hook"]))
      .toBe("https://dedicated.example/hook");
  });

  it("returns undefined when no gateway is configured", () => {
    expect(selectAiGatewayUrl(undefined, [" ", undefined])).toBeUndefined();
  });
});
