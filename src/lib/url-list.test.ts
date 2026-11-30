import { describe, expect, it } from "vitest";
import { decodeList, encodeList } from "./url-list";

/** Simulate a shared link: encode, put through URLSearchParams like the app does, read back. */
function roundTrip(values: string[]): string[] {
  const params = new URLSearchParams();
  params.set("titles", encodeList(values));
  const url = new URL(`https://uto-touren.test/?${params.toString()}`);
  return decodeList(url.searchParams.get("titles"));
}

describe("encodeList / decodeList", () => {
  it("keeps titles containing commas intact through a shared link", () => {
    const titles = ["Aiguille du Chardonnet 3824 m, Arête Forbes", "Piz Palü 3900 m"];
    expect(roundTrip(titles)).toEqual(titles);
  });

  it("round-trips other special characters", () => {
    const values = ["Jung-Alpinist/innen", "50% Steigung & mehr", "Grat; Abstieg #2", "Ü ä ß"];
    expect(roundTrip(values)).toEqual(values);
  });

  it("still reads links created before values were encoded", () => {
    expect(decodeList("Piz Palü 3900 m,Tödi")).toEqual(["Piz Palü 3900 m", "Tödi"]);
    expect(decodeList("Ht,Sk")).toEqual(["Ht", "Sk"]);
  });

  it("leaves malformed percent sequences from old links unchanged", () => {
    expect(decodeList("50% Rabatt")).toEqual(["50% Rabatt"]);
  });

  it("returns an empty list for a missing or empty parameter", () => {
    expect(decodeList(null)).toEqual([]);
    expect(decodeList("")).toEqual([]);
    expect(decodeList(",,")).toEqual([]);
  });
});
