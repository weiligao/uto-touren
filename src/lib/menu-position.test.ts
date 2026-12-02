import { describe, expect, it } from "vitest";
import { placeMenu } from "./menu-position";

const viewport = { width: 1000, height: 800 };
const menu = { width: 200, height: 100 };
/** A 60×30 trigger whose top edge is at `top`, right edge at `right`. */
const trigger = (top: number, right = 900) => ({ top, bottom: top + 30, left: right - 60, right });

describe("placeMenu", () => {
  it("opens below the trigger, right edges aligned, when there is room", () => {
    expect(placeMenu({ trigger: trigger(100), menu, viewport })).toEqual({ top: 134, left: 700, above: false });
  });

  it("opens above when it doesn't fit below and there is more room above", () => {
    expect(placeMenu({ trigger: trigger(720), menu, viewport })).toEqual({ top: 616, left: 700, above: true });
  });

  it("stays below when neither side fits but below has more room", () => {
    const tall = { width: 200, height: 700 };
    expect(placeMenu({ trigger: trigger(300), menu: tall, viewport }).above).toBe(false);
  });

  it("keeps a margin from the left and right edges", () => {
    expect(placeMenu({ trigger: trigger(100, 120), menu, viewport }).left).toBe(8);
    expect(placeMenu({ trigger: trigger(100, 1000), menu, viewport }).left).toBe(792);
  });

  it("pins to the left margin when the menu is wider than the viewport", () => {
    expect(placeMenu({ trigger: trigger(100), menu: { width: 1200, height: 100 }, viewport }).left).toBe(8);
  });

  // A short viewport (phone in landscape, or zoomed text) where the menu fits on neither
  // side of a trigger in the middle: it must still lie fully inside the viewport.
  describe("when the menu fits on neither side", () => {
    const short = { width: 640, height: 300 };
    const tallMenu = { width: 200, height: 200 };

    it("keeps the top inside the viewport when opening above", () => {
      const placed = placeMenu({ trigger: trigger(160, 600), menu: tallMenu, viewport: short });
      expect(placed.above).toBe(true);
      expect(placed.top).toBeGreaterThanOrEqual(8);
      expect(placed.top + tallMenu.height).toBeLessThanOrEqual(short.height - 8);
    });

    it("keeps the bottom inside the viewport when opening below", () => {
      const placed = placeMenu({ trigger: trigger(100, 600), menu: tallMenu, viewport: short });
      expect(placed.above).toBe(false);
      expect(placed.top + tallMenu.height).toBeLessThanOrEqual(short.height - 8);
      expect(placed.top).toBeGreaterThanOrEqual(8);
    });

    it("limits the height, to scroll inside the menu, when it is taller than the viewport", () => {
      const placed = placeMenu({ trigger: trigger(100, 600), menu: { width: 200, height: 500 }, viewport: short });
      expect(placed.maxHeight).toBe(short.height - 16);
      expect(placed.top).toBe(8);
    });

    it("sets no height limit when the menu fits the viewport", () => {
      expect(placeMenu({ trigger: trigger(100, 600), menu: tallMenu, viewport: short }).maxHeight).toBeUndefined();
    });
  });
});
