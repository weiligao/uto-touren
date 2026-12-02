import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import { SAC_FETCH_HEADERS, SAC_USER_AGENT } from "./sac-fetch";

describe("requests to sac-uto.ch", () => {
  it("identify the app by name, version and URL instead of posing as a browser", () => {
    expect(SAC_USER_AGENT).toMatch(/^UtoTouren\/\d+\.\d+\.\d+ \(\+https:\/\/\S+\)$/);
    expect(SAC_USER_AGENT).toContain(packageJson.version);
    expect(SAC_FETCH_HEADERS["User-Agent"]).toBe(SAC_USER_AGENT);
    expect(SAC_USER_AGENT).not.toMatch(/Mozilla|Chrome|Safari/);
  });
});
