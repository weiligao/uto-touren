import { SERVER_INSTRUCTIONS, registerTools } from "@/server/mcp/tools";
import { createMcpHandler } from "mcp-handler";
import packageJson from "../../../../package.json";

export const maxDuration = 30;

/**
 * Public MCP endpoint (Streamable HTTP, stateless) exposing cached tour data.
 * Connect clients to https://<host>/api/mcp. See /mcp for setup instructions.
 */
const handler = createMcpHandler(registerTools, {
  serverInfo: { name: "uto-touren", version: packageJson.version },
  instructions: SERVER_INSTRUCTIONS,
  // The tools only change with a deploy. The SDK advertises change notifications by
  // default, and clients then hold a stream open for them until maxDuration cuts it
  // off, over and over.
  capabilities: { tools: { listChanged: false } },
});

export { handler as DELETE, handler as GET, handler as POST };
