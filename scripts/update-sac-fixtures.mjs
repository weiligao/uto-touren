#!/usr/bin/env node
/**
 * Capture anonymised copies of sac-uto.ch pages for the parser tests.
 *
 *   node scripts/update-sac-fixtures.mjs
 *
 * Makes exactly two requests to sac-uto.ch (one result page, one detail page), so run
 * it by hand and only when the fixtures need refreshing, e.g. after SAC changed its
 * markup. Tests never contact sac-uto.ch; they read the saved files.
 *
 * The fixtures are committed to a public repository, so before saving:
 * - the result page keeps only the part the parser reads (#col1: search form,
 *   pagination and tour table), and leader names become "Leiter 1", "Leiter 2", …
 * - the detail page keeps only the labelled rows the parser reads
 * - remaining e-mail addresses and phone numbers are replaced
 * and the script refuses to save if any e-mail address or phone number is left.
 */
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";
import path from "node:path";

const YEAR = "2025"; // a complete past year, so the page content no longer changes
const LIST_URL = `https://www.sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=touren&selected_jahr=${YEAR}`;
const HEADERS = {
  // Honest, like the app's own requests (src/server/sac-fetch.ts).
  "User-Agent": "UtoTouren-fixture-update (+https://github.com/weiligao/uto-touren)",
  "Accept-Language": "de-CH,de;q=0.9,en;q=0.8",
};
const DETAIL_LABELS = [
  "Route / Details",
  "Zusatzinfo",
  "Ausrüstung",
  "Reiseroute",
  "Unterkunft / Verpflegung",
  "Kosten",
  "Anmeldung",
];
const OUT_DIR = path.join(import.meta.dirname, "..", "src", "server", "scrape", "__fixtures__");

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE = /(?:\+41|0041|\b0)\s?\d{2}(?:[\s/.-]?\d{2,3}){3}\b/g;

function scrub(html) {
  return html.replace(EMAIL, "person@example.org").replace(PHONE, "000 000 00 00");
}

function assertNoContactData(name, html) {
  const leftovers = [...(html.match(EMAIL) ?? []), ...(html.match(PHONE) ?? [])].filter(
    (m) => m !== "person@example.org" && m !== "000 000 00 00",
  );
  if (leftovers.length > 0) {
    throw new Error(`${name} still contains contact data (${leftovers.length} matches); not saving.`);
  }
}

async function get(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}`);
  }
  return response.text();
}

// 1. Result page: keep only #col1 (search form, pagination, tour table), drop scripts,
//    and anonymise the leader column (cell 10).
const content = new JSDOM(await get(LIST_URL)).window.document.querySelector("#col1");
if (!content) {
  throw new Error("#col1 not found: SAC's page layout changed");
}
const list = new JSDOM(`<!doctype html>\n<html lang="de"><body>\n${content.outerHTML}\n</body></html>\n`);
const listDocument = list.window.document;
listDocument.querySelectorAll("script, style, noscript, iframe").forEach((el) => el.remove());
let leaderNumber = 0;
listDocument.querySelectorAll("table tr").forEach((row) => {
  const cells = row.querySelectorAll("td");
  if (cells.length >= 11) {
    cells[10].textContent = `Leiter ${++leaderNumber}`;
  }
});
const listHtml = scrub(list.serialize());
assertNoContactData("tour-list", listHtml);

// 2. Detail page of the first tour: keep only the rows the parser reads.
const firstDetail = listDocument.querySelector("table tr td a[href*='page=detail']")?.getAttribute("href");
if (!firstDetail) {
  throw new Error("No detail link found on the result page");
}
const detailUrl = new URL(firstDetail, "https://sac-uto.ch").href;
const detail = new JSDOM(await get(detailUrl)).window.document;
const rows = [...detail.querySelectorAll("#droptours-detail tr")]
  .filter((row) => DETAIL_LABELS.includes(row.querySelector("td.touren_bold")?.textContent.trim()))
  .map((row) => row.outerHTML)
  .join("\n");
const detailHtml = scrub(
  `<!doctype html>\n<html lang="de"><body>\n<table id="droptours-detail">\n${rows}\n</table>\n</body></html>\n`,
);
assertNoContactData("tour-detail", detailHtml);

writeFileSync(path.join(OUT_DIR, `tour-list-${YEAR}.html`), listHtml);
writeFileSync(path.join(OUT_DIR, "tour-detail.html"), detailHtml);
// eslint-disable-next-line no-console -- this is a CLI script; the summary is its output
console.log(`Saved tour-list-${YEAR}.html (${leaderNumber} rows anonymised) and tour-detail.html to ${OUT_DIR}`);
