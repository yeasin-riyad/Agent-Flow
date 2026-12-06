
import "dotenv/config";
import express from "express";
import http from "http";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import cors from "cors";

import connectDb from "./config/db.js";

import authRoutes from "./routes/auth.routes.js";
import agentRoutes from "./routes/agent.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import integrationRoutes from "./routes/integration.routes.js";

import { getMcpTools, closeMcpAdapter } from "./mcp/mcpClient.js";

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 8000;

// ==========================================
// CORS CONFIGURATION
// ==========================================

const corsOptions = {
  origin: process.env.FRONTEND_URL,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// ==========================================
// ROUTES
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/agents", agentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/integrations", integrationRoutes);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AgentFlow API is running.",
  });
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  // console.log(`${signal} received. Shutting down AgentFlow...`);

  try {
    // 1. Stop accepting new HTTP connections
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // console.log("HTTP server closed successfully.");

    // 2. Close MCP adapter
    await closeMcpAdapter();

    // console.log("MCP adapter closed successfully.");

    // 3. Disconnect MongoDB
    await mongoose.disconnect();

    // console.log("MongoDB disconnected successfully.");

    process.exit(0);
  } catch (error) {
    console.error("Shutdown failed:", error);
    process.exit(1);
  }
};

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {
    // 1. Connect MongoDB
    await connectDb();

    console.log("MongoDB connected successfully.");

    // 2. Initialize MCP tools if required at startup
    // Uncomment if your application needs eager initialization.

    // const tools = await getMcpTools();

    // console.log(
    //   "Available MCP Tools:",
    //   tools.map((tool) => tool.name)
    // );

    // 3. Start HTTP server
    server.listen(PORT, () => {
      console.log(`AgentFlow server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);

    try {
      await closeMcpAdapter();
      await mongoose.disconnect();
    } catch (shutdownError) {
      console.error("Cleanup failed:", shutdownError);
    }

    process.exit(1);
  }
};

startServer();
