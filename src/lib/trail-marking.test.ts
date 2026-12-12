import { describe, expect, it } from "vitest";
import { trailMarking } from "./trail-marking";

describe("trailMarking", () => {
  it("maps the SAC hiking scale to the Swiss trail markings", () => {
    expect(["T1", "T2", "T3", "T4", "T5", "T6"].map(trailMarking)).toEqual([
      "hiking_trail",
      "mountain_hiking_trail",
      "mountain_hiking_trail",
      "alpine_hiking_trail",
      "alpine_hiking_trail",
      "alpine_hiking_trail",
    ]);
  });

  it("accepts + and - grades and surrounding spaces", () => {
    expect(trailMarking("T3+")).toBe("mountain_hiking_trail");
    expect(trailMarking(" T4- ")).toBe("alpine_hiking_trail");
  });

  it("has no marking for other scales, unknown grades or empty values", () => {
    for (const value of ["WS", "ZS+", "WT3", "K3", "T7", "T0", "T", "", "6a"]) {
      expect(trailMarking(value)).toBeNull();
    }
  });
});
