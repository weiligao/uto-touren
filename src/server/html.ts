import "server-only";
import { selectAll } from "css-select";
import type { AnyNode, Document, Element } from "domhandler";
import { parse } from "parse5";
import { adapter } from "parse5-htmlparser2-tree-adapter";

/** Parse an HTML page the way a browser does, into a tree that the domutils helpers can read. */
export function parseHtml(html: string): Document {
  return parse(html, { treeAdapter: adapter });
}

/** Every element below `root` that matches the CSS selector, in document order. */
export function findAll(selector: string, root: AnyNode): Element[] {
  return selectAll<AnyNode, Element>(selector, root);
}
