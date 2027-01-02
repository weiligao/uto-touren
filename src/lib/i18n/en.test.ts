import { GROUPS, SPECIAL_GROUP_ALLE, TOUR_TYPES } from "@/lib/constants";
import { TOUR_STATUSES } from "@/lib/types";
import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import { describe, expect, it } from "vitest";
import { getMessages, localeOfPath, localePath, otherLocale } from "./index";

const de = getMessages("de");
const en = getMessages("en");

/** Every string a dictionary holds, including the results of its functions for sample input. */
function allStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  if (typeof value === "function") {
    // A real slug as first argument, so lookups like tourTypePage find something.
    return allStrings((value as (...args: unknown[]) => unknown)("ski-tours", "Y"));
  }
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(allStrings);
  }
  return [];
}

describe("English messages", () => {
  it("names every SAC tour type in English, not just its code", () => {
    for (const { value } of TOUR_TYPES) {
      expect(en.data.tourType(value)).not.toBe(value);
      expect(en.data.tourTypeShort(value)).not.toBe(value);
    }
  });

  it("names every SAC group in English, and keeps unknown values as SAC wrote them", () => {
    for (const { value } of GROUPS) {
      expect(en.data.group(value)).not.toBe(value);
    }
    expect(en.data.group(SPECIAL_GROUP_ALLE)).toBe("All");
    expect(en.data.group("Neue Gruppe")).toBe("Neue Gruppe");
    expect(en.data.eventType("Kurs")).toBe("Course");
  });

  it("has every status and every tour type page", () => {
    for (const status of TOUR_STATUSES) {
      expect(en.data.status[status]).toBeTruthy();
      expect(en.data.statusSpoken[status]).toBeTruthy();
    }
    for (const page of TOUR_TYPE_PAGES) {
      const text = en.data.tourTypePage(page.slug);
      expect(text.name).not.toBe(page.slug);
      expect(text.intro).not.toBe("");
    }
  });

  it("words counts in English", () => {
    expect(en.data.duration(1)).toBe("1 day");
    expect(en.data.duration(2)).toBe("2 days");
    expect(en.tourTypePage.count(1)).toBe("1 upcoming tour");
    expect(en.tourTypePage.count(4)).toBe("4 upcoming tours");
    expect(en.results.advancedActive(1)).toBe("1 advanced filter active");
    expect(en.results.shownLong(3, 9)).toBe("3 of 9 tours shown");
  });

  it("contains no empty or undefined text, in either language", () => {
    for (const messages of [de, en]) {
      const strings = allStrings(messages);
      expect(strings.filter((s) => s.includes("undefined"))).toEqual([]);
      expect(strings.filter((s) => s.trim() === "")).toEqual([]);
    }
  });
});

describe("German short type names", () => {
  it("drop the grade range, for the table's type column", () => {
    expect(de.data.tourType("Wa")).toBe("Wandern (T1–T3)");
    expect(de.data.tourTypeShort("Wa")).toBe("Wandern");
    expect(de.data.tourTypeShort("Sk")).toBe("Skitour");
    expect(de.data.tourTypeShort("Zz")).toBe("Zz");
  });

  it("are the same in English: only the grade range is dropped", () => {
    expect(en.data.tourTypeShort("Wa")).toBe("Hike");
    expect(en.data.tourTypeShort("Ks")).toBe("Via ferrata tour");
    expect(en.data.tourTypeShort("Mb")).toBe("Mountain bike tour");
    for (const { value } of TOUR_TYPES) {
      expect(en.data.tourTypeShort(value)).toBe(en.data.tourType(value).replace(/ \(T\d–T\d\)$/, ""));
    }
  });
});

describe("locale paths", () => {
  it("leaves German paths alone and prefixes English ones with /en", () => {
    expect(localePath("de", "/tours/ski-tours")).toBe("/tours/ski-tours");
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/?types=Sk")).toBe("/en?types=Sk");
    expect(localePath("en", "/tours/ski-tours")).toBe("/en/tours/ski-tours");
  });

  it("switches to the other language", () => {
    expect(otherLocale("de")).toBe("en");
    expect(otherLocale("en")).toBe("de");
  });
});

describe("localeOfPath", () => {
  it("is English under /en and German everywhere else", () => {
    for (const path of ["/en", "/en/account", "/en?types=Sk", "/en#top"]) {
      expect(localeOfPath(path)).toBe("en");
    }
    for (const path of ["/", "/account", "/english", "/entdecken"]) {
      expect(localeOfPath(path)).toBe("de");
    }
  });
});
