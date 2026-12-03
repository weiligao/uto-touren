import { describe, expect, it } from "vitest";
import { prefersEnglish } from "./browser-language";

describe("prefersEnglish", () => {
  it("follows the first German or English entry", () => {
    expect(prefersEnglish(["en-US", "de"])).toBe(true);
    expect(prefersEnglish(["fr", "en-GB", "de-CH"])).toBe(true);
    expect(prefersEnglish(["de-CH", "en"])).toBe(false);
    expect(prefersEnglish(["it", "de", "en"])).toBe(false);
  });

  it("is false without German or English, or without any language", () => {
    expect(prefersEnglish(["fr", "it"])).toBe(false);
    expect(prefersEnglish([])).toBe(false);
  });

  it("ignores case and region", () => {
    expect(prefersEnglish(["EN"])).toBe(true);
    expect(prefersEnglish(["De-AT", "en"])).toBe(false);
  });
});
