// X (Twitter) uses its own image tag, inherited from the root layout otherwise, so the
// tour type pages serve the same preview there. Config exports are written out because
// Next reads them statically.
import Image, { generateStaticParams } from "./opengraph-image";

export const alt = "Tourenart der SAC-Sektion Uto auf UtoTouren";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export { generateStaticParams };
export default Image;
