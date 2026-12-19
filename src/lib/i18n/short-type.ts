/** For the table's type column: the tour type's name without its grade range ("Hike (T1–T3)" → "Hike"). */
export function shortTourType(label: string): string {
  return label.replace(/\s*\(.*\)$/, "");
}
