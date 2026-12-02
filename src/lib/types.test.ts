import { describe, expect, it } from "vitest";
import { STATUS_LABELS } from "./constants";
import { TOUR_STATUSES, isTourStatus } from "./types";

describe("tour statuses", () => {
  it("recognises exactly the listed statuses", () => {
    for (const status of TOUR_STATUSES) {
      expect(isTourStatus(status)).toBe(true);
    }
    for (const value of ["closed", "Open", "", null, undefined, 1, {}]) {
      expect(isTourStatus(value)).toBe(false);
    }
  });

  it("has a label for every status and no others", () => {
    expect(Object.keys(STATUS_LABELS).sort()).toEqual([...TOUR_STATUSES].sort());
  });
});
