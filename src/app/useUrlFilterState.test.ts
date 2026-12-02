// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useUrlFilterState } from "./useUrlFilterState";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("types=Ht") }));

describe("useUrlFilterState", () => {
  it("keeps the same filter object when only the view changes, so filtering isn't redone", () => {
    const { result } = renderHook(() => useUrlFilterState());
    const before = result.current.selectedFilters;

    act(() => result.current.setViewMode("calendar"));

    expect(result.current.viewMode).toBe("calendar");
    expect(result.current.selectedFilters).toBe(before);
    expect(window.location.search).toContain("view=calendar");
  });

  it("gives a new filter object when a filter changes", () => {
    const { result } = renderHook(() => useUrlFilterState());
    const before = result.current.selectedFilters;

    act(() => result.current.selectedFilters.setSelectedYears(new Set(["2026"])));

    expect(result.current.selectedFilters).not.toBe(before);
    expect([...result.current.selectedFilters.selectedYears]).toEqual(["2026"]);
    expect([...result.current.selectedFilters.selectedTourTypes]).toEqual(["Ht"]);
  });
});
