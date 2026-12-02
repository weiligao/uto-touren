/** A box in viewport coordinates, as returned by getBoundingClientRect(). */
export interface ViewportRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MenuPlacement {
  /** Viewport coordinates of the menu's top-left corner. */
  top: number;
  left: number;
  /** True when the menu opens above its trigger because there is more room there. */
  above: boolean;
}

/**
 * Where to put a dropdown menu next to its trigger, in viewport coordinates: below the
 * trigger, right edges aligned, unless the menu doesn't fit below and there is more room
 * above. Kept `margin` away from the viewport's edges where possible.
 */
export function placeMenu({
  trigger,
  menu,
  viewport,
  gap = 4,
  margin = 8,
}: {
  trigger: ViewportRect;
  menu: { width: number; height: number };
  viewport: { width: number; height: number };
  gap?: number;
  margin?: number;
}): MenuPlacement {
  const roomBelow = viewport.height - margin - (trigger.bottom + gap);
  const roomAbove = trigger.top - gap - margin;
  const above = menu.height > roomBelow && roomAbove > roomBelow;
  const top = above ? trigger.top - gap - menu.height : trigger.bottom + gap;

  const maxLeft = viewport.width - margin - menu.width;
  const left = Math.max(margin, Math.min(trigger.right - menu.width, maxLeft));

  return { top, left, above };
}
