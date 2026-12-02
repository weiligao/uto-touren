import type { ReactNode } from "react";
import { TopoLines } from "./TopoLines";

/**
 * Dark map-ink band at the top of the tour pages, with contour lines fading in on the
 * right. Text on it uses white and rock-300, both well above AA contrast on rock-900.
 */
export function BrandHeader({ children }: { children: ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden bg-rock-900 text-white">
      <TopoLines className="absolute inset-y-0 right-0 -z-10 h-full w-full sm:w-3/5 [mask-image:linear-gradient(to_right,transparent,black_45%)] opacity-40 sm:opacity-100" />
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5">{children}</div>
    </header>
  );
}
