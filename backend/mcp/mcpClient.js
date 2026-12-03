import { MCPAdapter } from "@langchain/mcp-adapters";

import path from "node:path";
import { fileURLToPath } from "node:url";

// ==========================================
// PATH CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverPath = path.join(__dirname, "server.js");

// ==========================================
// USER-SCOPED ADAPTERS
// ==========================================

const adapters = new Map();

let closing = false;

// ==========================================
// CREATE USER ADAPTER
// ==========================================

const createUserAdapter = (userId) => {
  const adapter = new MCPAdapter({
    servers: {
      automate: {
        transport: "stdio",

        command: process.execPath,

        args: [serverPath],

        env: {
          ...process.env,
          AGENTFLOW_USER_ID: String(userId),
        },
      },
    },
  });

  return {
    adapter,
    toolsPromise: null,
  };
};

// ==========================================
// GET MCP TOOLS
// ==========================================

export const getMcpTools = async (userId) => {
  if (closing) {
    throw new Error("MCP adapters are shutting down.");
  }

  if (!userId) {
    throw new Error("User ID is required for MCP tools.");
  }

  const key = String(userId);

  let entry = adapters.get(key);

  if (!entry) {
    entry = createUserAdapter(key);

    adapters.set(key, entry);
  }

  if (!entry.toolsPromise) {
    entry.toolsPromise = entry.adapter
      .listTools()
      .then((tools) => {
        console.log(
          `MCP tools loaded for user ${key}:`,
          tools.map((tool) => tool.name)
        );

        return tools;
      })
      .catch((error) => {
        entry.toolsPromise = null;

        console.error(
          `MCP tool discovery failed for user ${key}:`,
          error.message
        );

        throw error;
      });
  }

  return entry.toolsPromise;
};

// ==========================================
// CLOSE ALL MCP ADAPTERS
// ==========================================

export const closeMcpAdapter = async () => {
  if (closing) return;

  closing = true;

  const entries = [...adapters.values()];

  const results = await Promise.allSettled(
    entries.map(({ adapter }) => adapter.close())
  );

  adapters.clear();

  const failed = results.filter(
    (result) => result.status === "rejected"
  );

  if (failed.length) {
    console.error(
      `${failed.length} MCP adapter(s) failed to close.`
    );
  } else {
    console.log("All MCP adapters closed successfully.");
  }
};