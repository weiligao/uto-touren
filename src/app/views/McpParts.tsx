import { APP_URL } from "@/app/seo";
import type { Locale } from "@/lib/i18n";

// Shared parts of the MCP page. Its prose is written per language in each page file
// (app/(de)/mcp, app/(en)/en/mcp), like the legal texts: long text with inline links
// and code reads and edits better as one piece than as dictionary fragments.

export const MCP_URL = `${APP_URL}/api/mcp`;

export const inlineCodeClass = "bg-rock-100 rounded px-1 py-0.5 text-xs";
export const linkClass = "text-glacier-600 underline underline-offset-2 hover:text-glacier-800";

/**
 * Official help pages on adding a custom MCP server ("connector"), in the page's
 * language where the provider offers one (Grok: English only). Checked 2026-12-05;
 * menu names and plan rules change often, which is why the page links here instead of
 * describing them.
 */
export const ASSISTANT_HELP: Record<Locale, { name: string; href: string }[]> = {
  de: [
    {
      name: "Claude",
      href: "https://support.claude.com/de/articles/11175166-erste-schritte-mit-benutzerdefinierten-connectoren-mit-remote-mcp",
    },
    {
      name: "ChatGPT",
      href: "https://help.openai.com/de-de/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
    },
    { name: "Gemini", href: "https://support.google.com/gemini/answer/17209137?hl=de" },
    { name: "Grok", href: "https://docs.grok.com/grok/connectors#custom-mcp-connectors" },
    {
      name: "Perplexity",
      href: "https://www.perplexity.ai/help-center/de/articles/13915507-benutzerdefinierte-remote-connectors-hinzufugen",
    },
  ],
  en: [
    {
      name: "Claude",
      href: "https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp",
    },
    {
      name: "ChatGPT",
      href: "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
    },
    { name: "Gemini", href: "https://support.google.com/gemini/answer/17209137?hl=en" },
    { name: "Grok", href: "https://docs.grok.com/grok/connectors#custom-mcp-connectors" },
    {
      name: "Perplexity",
      href: "https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors",
    },
  ],
};

/** The mcp-remote configuration for clients that only run local (stdio) servers. */
export const MCP_REMOTE_CONFIG = `{
  "mcpServers": {
    "uto-touren": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${MCP_URL}"]
    }
  }
}`;

/**
 * Preformatted, horizontally scrollable code block. Focusable so keyboard users
 * can scroll long lines (WCAG 2.1.1). A focusable scroll container needs a role and
 * accessible name, hence role="region" with aria-label.
 */
export function CodeBlock({
  label,
  children,
  className = "",
}: {
  label: string;
  children: string;
  className?: string;
}) {
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={label}
      className={`bg-ink text-ink-muted rounded-md px-3 py-2 text-xs overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500 focus-visible:ring-offset-2 ${className}`}
    >
      <code>{children}</code>
    </pre>
  );
}
