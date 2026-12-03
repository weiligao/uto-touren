import { describe, expect, it } from "vitest";
import { preferredSiteLanguage } from "./browser-language";

describe("preferredSiteLanguage", () => {
  it("follows the first German or English entry", () => {
    expect(preferredSiteLanguage(["en-US", "de"])).toBe("en");
    expect(preferredSiteLanguage(["fr", "en-GB", "de-CH"])).toBe("en");
    expect(preferredSiteLanguage(["de-CH", "en"])).toBe("de");
    expect(preferredSiteLanguage(["it", "de", "en"])).toBe("de");
  });

  it("is null without German or English, or without any language", () => {
    expect(preferredSiteLanguage(["fr", "it"])).toBeNull();
    expect(preferredSiteLanguage([])).toBeNull();
  });

  it("ignores case and region", () => {
    expect(preferredSiteLanguage(["EN"])).toBe("en");
    expect(preferredSiteLanguage(["De-AT", "en"])).toBe("de");
  });
});
