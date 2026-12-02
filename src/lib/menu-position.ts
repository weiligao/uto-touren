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
  /** Set when the menu is taller than the viewport: cap its height and let it scroll. */
  maxHeight?: number;
}

/**
 * Where to put a dropdown menu next to its trigger, in viewport coordinates: below the
 * trigger, right edges aligned, unless the menu doesn't fit below and there is more room
 * above. The menu always stays inside the viewport, `margin` from its edges: if it fits
 * on neither side it is moved in (overlapping the trigger), and if it is taller than the
 * viewport it gets a `maxHeight` to scroll within. A fixed menu can't be scrolled to,
 * so anything outside the viewport would be unreachable.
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

  const available = Math.max(0, viewport.height - 2 * margin);
  const height = Math.min(menu.height, available);
  const preferredTop = above ? trigger.top - gap - height : trigger.bottom + gap;
  const top = Math.max(margin, Math.min(preferredTop, viewport.height - margin - height));

  const maxLeft = viewport.width - margin - menu.width;
  const left = Math.max(margin, Math.min(trigger.right - menu.width, maxLeft));

  return { top, left, above, ...(menu.height > available ? { maxHeight: available } : {}) };
}
