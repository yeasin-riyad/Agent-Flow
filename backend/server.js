
import "dotenv/config";

import http from "http";
import mongoose from "mongoose";

import app from "./index.js";
import connectDb from "./config/db.js";
import { closeMcpAdapter } from "./mcp/mcpClient.js";

const PORT = process.env.PORT || 8000;

const server = http.createServer(app);

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {
    await connectDb();

    server.listen(PORT, () => {
      console.log(
        `AgentFlow server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down...`);

  try {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    await closeMcpAdapter();

    await mongoose.disconnect();

    console.log("AgentFlow shutdown completed.");
    process.exit(0);
  } catch (error) {
    console.error("Shutdown failed:", error);
    process.exit(1);
  }
};

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

startServer();
