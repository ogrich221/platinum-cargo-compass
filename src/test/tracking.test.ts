import { describe, expect, it } from "vitest";
import { findShipment } from "../lib/site";

describe("findShipment", () => {
  it("finds a shipment ignoring case and spaces", () => {
    expect(findShipment("  cpc-exp-772910 ")?.status).toBe("In transit");
  });
  it("returns nothing for an unknown number", () => {
    expect(findShipment("CPC-XXX-000000")).toBeUndefined();
  });
});
