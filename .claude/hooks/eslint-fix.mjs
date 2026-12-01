#!/usr/bin/env node
/**
 * Claude Code PostToolUse hook (Edit|Write): run `eslint --fix` on the edited file.
 *
 * Reads the hook payload from stdin. Only lints .ts/.tsx/.mjs/.js files inside this
 * project. If problems remain after fixing, exits with code 2 so Claude sees the
 * ESLint output and can fix the rest; otherwise exits 0 silently.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

let filePath;
try {
  const payload = JSON.parse(readFileSync(0, "utf8"));
  filePath = payload.tool_response?.filePath ?? payload.tool_input?.file_path;
} catch {
  process.exit(0); // Not a payload we understand; never get in the way.
}

if (!filePath || !/\.(tsx?|mjs|js)$/.test(filePath)) { process.exit(0); }

const absolute = path.resolve(projectDir, filePath);
const relative = path.relative(projectDir, absolute);
if (relative.startsWith("..") || path.isAbsolute(relative) || relative.startsWith("node_modules")) {
  process.exit(0);
}

const eslint = path.join(projectDir, "node_modules", ".bin", "eslint");
if (!existsSync(eslint) || !existsSync(absolute)) { process.exit(0); }

const result = spawnSync(eslint, ["--fix", "--no-warn-ignored", relative], {
  cwd: projectDir,
  encoding: "utf8",
});

if (result.status === 1) {
  // Lint errors that --fix could not resolve: hand them back to Claude.
  process.stderr.write(`ESLint found problems in ${relative} that need fixing:\n${result.stdout}`);
  process.exit(2);
}
process.exit(0);
