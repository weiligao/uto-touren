import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCachedToursOnly: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/server/tours", () => ({ getCachedToursOnly: mocks.getCachedToursOnly }));
vi.mock("@/server/rate-limit", () => ({ checkRateLimit: mocks.checkRateLimit }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { POST } from "./route";

function rpc(method: string, params: unknown, headers: Record<string, string> = {}) {
  return new Request("https://uto-touren.test/api/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}

/** Parse a JSON-RPC response that may be delivered as a single SSE event. */
async function readResult(res: Response) {
  const text = await res.text();
  const data = text.startsWith("{")
    ? text
    : text
        .split("\n")
        .find((l) => l.startsWith("data: "))
        ?.slice(6);
  return JSON.parse(data ?? "null");
}

beforeEach(() => {
  mocks.getCachedToursOnly.mockReset().mockResolvedValue([]);
  mocks.checkRateLimit.mockReset().mockResolvedValue({ ok: true });
});

describe("POST /api/mcp", () => {
  it("lists the three tools", async () => {
    const body = await readResult(await POST(rpc("tools/list", {})));
    expect(body.result.tools.map((t: { name: string }) => t.name).sort()).toEqual([
      "get_reference_data",
      "get_tour_details",
      "search_tours",
    ]);
  });

  it("passes the HTTP request to tools so rate limits are per client", async () => {
    const res = await POST(
      rpc("tools/call", { name: "search_tours", arguments: {} }, { "x-forwarded-for": "203.0.113.7" }),
    );
    const body = await readResult(res);
    expect(body.result.isError).toBeFalsy();
    const [req] = mocks.checkRateLimit.mock.calls[0] as [Request | undefined];
    expect(req?.headers.get("x-forwarded-for")).toBe("203.0.113.7");
  });

  it("ends a subscription to tool changes at once, instead of holding the stream open", async () => {
    const res = await POST(
      rpc(
        "subscriptions/listen",
        {
          notifications: { toolsListChanged: true },
          _meta: {
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientCapabilities": {},
          },
        },
        { "mcp-protocol-version": "2026-07-28", "mcp-method": "subscriptions/listen" },
      ),
    );
    // Reads to the end of the stream, so this times out if the server keeps it open.
    const text = await res.text();
    expect(text).toContain("notifications/subscriptions/acknowledged");
    expect(text).toContain('"resultType":"complete"');
  });

  it("rejects invalid arguments before running the tool", async () => {
    const body = await readResult(await POST(rpc("tools/call", { name: "search_tours", arguments: { limit: 1000 } })));
    expect(body.result.isError).toBe(true);
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });
});
