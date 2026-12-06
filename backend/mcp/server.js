import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

import { TavilySearch } from "@langchain/tavily";
import { google } from "googleapis";
import mongoose from "mongoose";

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { encryptToken, decryptToken } from "../utils/tokenEncryption.js";
import Integration from "../models/integration.model.js";

// ==========================================
// 1. ENVIRONMENT
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../.env"),
});

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is missing.");
}

if (!process.env.GOOGLE_CLIENT_ID) {
  throw new Error("GOOGLE_CLIENT_ID is missing.");
}

if (!process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error("GOOGLE_CLIENT_SECRET is missing.");
}

if (!process.env.GOOGLE_TOKEN_ENCRYPTION_KEY) {
  throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY is missing.");
}

if (!process.env.TAVILY_API_KEY) {
  throw new Error("TAVILY_API_KEY is missing.");
}

// ==========================================
// 2. INITIALIZE SERVICES
// ==========================================

const tavilySearch = new TavilySearch({
  maxResults: 5,
  topic: "general",
});

// ==========================================
// 3. RESPONSE HELPERS
// ==========================================

const successResult = (data) => ({
  content: [
    {
      type: "text",
      text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
    },
  ],
});

const errorResult = (message) => ({
  content: [
    {
      type: "text",
      text: message,
    },
  ],
  isError: true,
});

// ==========================================
// 4. AUTHENTICATED USER CONTEXT
// ==========================================

// This value comes from the backend-created MCP process.
// Never accept userId from the LLM's tool arguments.

const getAuthenticatedUserId = () => {
  const userId = process.env.AGENTFLOW_USER_ID;

  if (!userId) {
    throw new Error("Authenticated user context is missing.");
  }

  return userId;
};

// ==========================================
// 5. GOOGLE INTEGRATION
// ==========================================

const getGoogleIntegration = async (service, accountEmail) => {
  const userId = getAuthenticatedUserId();

  const filter = {
    userId,
    provider: "google",
    services: service,
    status: "connected",
  };

  if (accountEmail) {
    filter["account.email"] = accountEmail.toLowerCase();
  }

  const integration = await Integration.findOne(filter)
    .select("+tokens.accessToken +tokens.refreshToken")
    .sort({ connectedAt: -1 });

  if (!integration) {
    throw new Error(`No connected Google account found for ${service}.`);
  }

  if (!integration.tokens?.accessToken && !integration.tokens?.refreshToken) {
    throw new Error("Google credentials are unavailable.");
  }

  return integration;
};

// ==========================================
// 6. GOOGLE OAUTH CLIENT
// ==========================================

const createGoogleClient = async (service, accountEmail) => {
  const integration = await getGoogleIntegration(service, accountEmail);

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  const accessToken = decryptToken(integration.tokens.accessToken);

  const refreshToken = decryptToken(integration.tokens.refreshToken);

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
    expiry_date: integration.tokens.expiresAt
      ? new Date(integration.tokens.expiresAt).getTime()
      : undefined,
  });

  // Save refreshed tokens securely.
  oauth2Client.on("tokens", async (tokens) => {
    try {
      const updates = {};

      if (tokens.access_token) {
        updates["tokens.accessToken"] = encryptToken(tokens.access_token);
      }

      if (tokens.refresh_token) {
        updates["tokens.refreshToken"] = encryptToken(tokens.refresh_token);
      }

      if (tokens.expiry_date) {
        updates["tokens.expiresAt"] = new Date(tokens.expiry_date);
      }

      if (Object.keys(updates).length > 0) {
        await Integration.updateOne(
          {
            _id: integration._id,
            userId: integration.userId,
          },
          {
            $set: updates,
          },
        );
      }
    } catch (error) {
      console.error(
        "Failed to persist refreshed Google credentials:",
        error.message,
      );
    }
  });

  return {
    oauth2Client,
    integration,
  };
};

// ==========================================
// 7. EMAIL HELPERS
// ==========================================

// ---------------------------------

const sanitizeHeader = (value = "") => {
  return String(value)
    .replace(/[\r\n]/g, " ")
    .trim();
};


import { fileTypeFromBuffer } from "file-type";

const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const downloadCloudinaryAttachment = async (attachment) => {
  const { name, type, url } = attachment;

  if (!name || !url) {
    throw new Error("Invalid attachment metadata.");
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("Invalid attachment URL.");
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

  const expectedFolder = "/agentflow/chat-attachments/";

  // Validate Cloudinary URL
  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "res.cloudinary.com" ||
    parsedUrl.port ||
    parsedUrl.username ||
    parsedUrl.password ||
    !cloudName ||
    !parsedUrl.pathname.startsWith(`/${cloudName}/`)
  ) {
    throw new Error("Invalid Cloudinary attachment URL.");
  }

  // Validate expected upload folder
  const uploadIndex = parsedUrl.pathname.indexOf("/upload/");

  if (uploadIndex === -1) {
    throw new Error("Invalid Cloudinary upload URL.");
  }

  const assetPath = parsedUrl.pathname.slice(uploadIndex + 8);

  const versionIndex = assetPath.search(/v\d+\//);

  if (versionIndex === -1) {
    throw new Error("Invalid Cloudinary asset path.");
  }

  const publicPath = assetPath.slice(
    versionIndex + assetPath.match(/^.*?v\d+\//)[0].length
  );

  if (!publicPath.startsWith("agentflow/chat-attachments/")) {
    throw new Error("Attachment does not belong to AgentFlow uploads.");
  }

  // Download without following external redirects
  const response = await fetch(parsedUrl, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    throw new Error(`Unable to download attachment: ${name}`);
  }

  const contentLength = Number(
    response.headers.get("content-length") || 0
  );

  if (contentLength > MAX_ATTACHMENT_SIZE) {
    throw new Error(`Attachment ${name} exceeds the 20 MB limit.`);
  }

  // Read actual file bytes
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!buffer.length) {
    throw new Error(`Attachment ${name} is empty.`);
  }

  if (buffer.length > MAX_ATTACHMENT_SIZE) {
    throw new Error(`Attachment ${name} exceeds the 20 MB limit.`);
  }

  // Detect actual file type where possible
  const detectedType = await fileTypeFromBuffer(buffer);

  const actualType =
    detectedType?.mime || type || "application/octet-stream";

  if (
    !ALLOWED_MIME_TYPES.has(actualType) ||
    (type && type !== actualType)
  ) {
    throw new Error(`Unsupported or mismatched file type: ${name}`);
  }

  return {
    name: sanitizeHeader(name),
    type: actualType,
    buffer,
  };
};



const encodeMimeFilename = (filename) => {
  return encodeURIComponent(filename)
    .replace(/['()*]/g, (char) =>
      `%${char.charCodeAt(0).toString(16).toUpperCase()}`
    );
};

const createMimeMessage = ({
  to,
  cc = [],
  subject,
  body,
  attachments = [],
}) => {
  const boundary = `agentflow_${Date.now()}_${crypto.randomUUID()}`;

  const wrapBase64 = (buffer) => {
    return buffer
      .toString("base64")
      .match(/.{1,76}/g)
      ?.join("\r\n") || "";
  };

  const lines = [
    `To: ${to.join(", ")}`,
    ...(cc.length ? [`Cc: ${cc.join(", ")}`] : []),
    `Subject: ${encodeSubject(sanitizeHeader(subject))}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(Buffer.from(body, "utf8")),
  ];

  for (const attachment of attachments) {
    const filename = encodeMimeFilename(attachment.name);

    lines.push(
      `--${boundary}`,
      `Content-Type: ${attachment.type}`,
      "Content-Transfer-Encoding: base64",
      `Content-Disposition: attachment; filename*=UTF-8''${filename}`,
      "",
      wrapBase64(attachment.buffer)
    );
  }

  lines.push(`--${boundary}--`, "");

  const mimeMessage = lines.join("\r\n");

  return Buffer.from(mimeMessage, "utf8").toString("base64url");
};

// ----------------------------------

const normalizeEmails = (value) => {
  if (!value) return [];

  return Array.isArray(value) ? value : [value];
};

const encodeSubject = (subject) => {
  return `=?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`;
};

const decodeBase64Url = (value = "") => {
  return Buffer.from(value, "base64url").toString("utf8");
};

const getEmailBody = (payload) => {
  let plainText = "";
  let htmlText = "";

  const visit = (part) => {
    if (!part) return;

    const mimeType = part.mimeType;
    const data = part.body?.data;

    if (data) {
      const decoded = decodeBase64Url(data);

      if (mimeType === "text/plain" && !plainText) {
        plainText = decoded;
      }

      if (mimeType === "text/html" && !htmlText) {
        htmlText = decoded;
      }
    }

    part.parts?.forEach(visit);
  };

  visit(payload);

  return plainText || htmlText || "";
};

const getHeader = (headers = [], name) => {
  return (
    headers.find((header) => header.name.toLowerCase() === name.toLowerCase())
      ?.value || ""
  );
};

// ==========================================
// 8. SAFE CALCULATOR
// ==========================================

// Supports:
// + - * / % ** ( )

const calculateExpression = (expression) => {
  const input = expression.trim();

  if (!input || input.length > 200) {
    throw new Error("Invalid mathematical expression.");
  }

  const tokens = [];
  const regex = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|(\*\*|[()+\-*/%]))/gy;

  let position = 0;

  while (position < input.length) {
    regex.lastIndex = position;

    const match = regex.exec(input);

    if (!match) {
      throw new Error("Expression contains invalid characters.");
    }

    tokens.push(match[1] || match[2]);
    position = regex.lastIndex;
  }

  let index = 0;

  const peek = () => tokens[index];

  const consume = () => tokens[index++];

  const parsePrimary = () => {
    const token = consume();

    if (token === "(") {
      const value = parseExpression();

      if (consume() !== ")") {
        throw new Error("Missing closing parenthesis.");
      }

      return value;
    }

    if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error("Invalid number.");
    }

    return Number(token);
  };

  const parsePower = () => {
    const left = parsePrimary();

    if (peek() === "**") {
      consume();
      return left ** parseUnary();
    }

    return left;
  };

  const parseUnary = () => {
    if (peek() === "+") {
      consume();
      return parseUnary();
    }

    if (peek() === "-") {
      consume();
      return -parseUnary();
    }

    return parsePower();
  };

  const parseTerm = () => {
    let value = parseUnary();

    while (["*", "/", "%"].includes(peek())) {
      const operator = consume();
      const right = parseUnary();

      if ((operator === "/" || operator === "%") && right === 0) {
        throw new Error("Division by zero is not allowed.");
      }

      if (operator === "*") value *= right;
      if (operator === "/") value /= right;
      if (operator === "%") value %= right;
    }

    return value;
  };

  const parseExpression = () => {
    let value = parseTerm();

    while (["+", "-"].includes(peek())) {
      const operator = consume();
      const right = parseTerm();

      if (operator === "+") value += right;
      if (operator === "-") value -= right;
    }

    return value;
  };

  const result = parseExpression();

  if (index !== tokens.length) {
    throw new Error("Invalid mathematical expression.");
  }

  if (!Number.isFinite(result)) {
    throw new Error("Calculation result is not finite.");
  }

  return Number(result.toPrecision(12));
};

// ==========================================
// 9. CREATE MCP SERVER
// ==========================================

const createMcpServer = () => {
  const server = new McpServer({
    name: "agent-flow-mcp-server",
    version: "1.0.0",
  });

  // ========================================
  // TOOL 1: WEB SEARCH
  // ========================================

  server.registerTool(
    "web.search",
    {
      description:
        "Search the internet for current information, tutorials, documentation, and news.",

      inputSchema: z.object({
        query: z.string().min(1),
      }),
    },

    async ({ query }) => {
      try {
        const result = await tavilySearch.invoke({
          query,
        });

        return successResult(result);
      } catch (error) {
        console.error("Web search error:", error.message);

        return errorResult("Web search failed.");
      }
    },
  );

  // ========================================
  // TOOL 2: SEND EMAIL
  // ========================================

  server.registerTool(
    "send.email",
    {
      description:
        "Send an email using the authenticated user's connected Gmail account. Requires user approval before execution.",

      inputSchema: z.object({
        accountEmail: z.string().email().optional(),

        to: z.union([z.string().email(), z.array(z.string().email()).min(1)]),

        cc: z
          .union([z.string().email(), z.array(z.string().email())])
          .optional(),

        subject: z.string().min(1).max(250),

        body: z.string().min(1).max(20000),

        attachments: z
          .array(
            z.object({
              name: z.string().min(1),
              type: z.string().min(1),
              url: z.string().url(),
            }),
          )
          .max(10)
          .optional()
          .default([]),
      }),
    },

    async ({ accountEmail, to, cc, subject, body, attachments = [] }) => {
      try {
        const { oauth2Client } = await createGoogleClient(
          "gmail",
          accountEmail,
        );

        const gmail = google.gmail({
          version: "v1",
          auth: oauth2Client,
        });

        const recipients = normalizeEmails(to);
        const ccRecipients = normalizeEmails(cc);

        // Download actual file bytes from Cloudinary.
        const downloadedAttachments = await Promise.all(
          attachments.map(downloadCloudinaryAttachment),
        );

        const raw = createMimeMessage({
          to: recipients,
          cc: ccRecipients,
          subject,
          body,
          attachments: downloadedAttachments,
        });

        const response = await gmail.users.messages.send({
          userId: "me",
          requestBody: {
            raw,
          },
        });

        return successResult({
          success: true,
          message: "Email sent successfully.",
          messageId: response.data.id,
          threadId: response.data.threadId,
          to: recipients,
          subject,
          attachments: downloadedAttachments.map((file) => file.name),
        });
      } catch (error) {
        console.error("Send email error:", error);

        return errorResult(error.message || "Unable to send email.");
      }
    },
  );

  // ========================================
  // TOOL 3: READ EMAIL
  // ========================================

  server.registerTool(
    "read.email",
    {
      description:
        "Read emails from the authenticated user's Gmail inbox. This is a read-only operation.",

      inputSchema: z.object({
        accountEmail: z.string().email().optional(),

        query: z.string().optional().default("in:inbox"),

        maxResults: z.number().int().min(1).max(20).default(10),
      }),
    },

    async ({ accountEmail, query, maxResults }) => {
      try {
        const { oauth2Client } = await createGoogleClient(
          "gmail",
          accountEmail,
        );

        const gmail = google.gmail({
          version: "v1",
          auth: oauth2Client,
        });

        const listResponse = await gmail.users.messages.list({
          userId: "me",
          q: query,
          maxResults,
        });

        const messageIds = listResponse.data.messages || [];

        if (messageIds.length === 0) {
          return successResult({
            success: true,
            total: 0,
            emails: [],
          });
        }

        const emails = await Promise.all(
          messageIds.map(async ({ id }) => {
            const response = await gmail.users.messages.get({
              userId: "me",
              id,
              format: "full",
            });

            const message = response.data;
            const headers = message.payload?.headers || [];

            return {
              id: message.id,
              threadId: message.threadId,
              from: getHeader(headers, "From"),
              to: getHeader(headers, "To"),
              subject: getHeader(headers, "Subject"),
              date: getHeader(headers, "Date"),
              snippet: message.snippet,
              body: getEmailBody(message.payload).slice(0, 4000),
            };
          }),
        );

        return successResult({
          success: true,
          total: emails.length,
          emails,
        });
      } catch (error) {
        console.error("Read email error:", error.message);

        return errorResult(
          "Unable to read emails. Check Gmail connection and permissions.",
        );
      }
    },
  );

  // ========================================
  // TOOL 4: CALCULATOR
  // ========================================

  server.registerTool(
    "calculator",
    {
      description:
        "Perform mathematical calculations. Supports addition, subtraction, multiplication, division, modulo, exponentiation, and parentheses.",

      inputSchema: z.object({
        expression: z.string().min(1).max(200),
      }),
    },

    async ({ expression }) => {
      try {
        const result = calculateExpression(expression);

        return successResult({
          expression,
          result,
        });
      } catch (error) {
        return errorResult(error.message);
      }
    },
  );

  // ========================================
  // TOOL 5: CREATE CALENDAR EVENT
  // ========================================

  server.registerTool(
    "create.event",
    {
      description:
        "Create a new event in the authenticated user's primary Google Calendar. Requires user approval before execution. Provide RFC3339 start and end date-time values.",

      inputSchema: z.object({
        accountEmail: z.string().email().optional(),

        summary: z.string().min(1).max(250),

        description: z.string().max(5000).optional(),

        location: z.string().max(500).optional(),

        startDateTime: z.string().min(1),

        endDateTime: z.string().min(1),

        timeZone: z.string().default("Asia/Dhaka"),

        attendees: z.array(z.string().email()).optional(),
      }),
    },

    async ({
      accountEmail,
      summary,
      description,
      location,
      startDateTime,
      endDateTime,
      timeZone,
      attendees,
    }) => {
      try {
        const start = new Date(startDateTime);
        const end = new Date(endDateTime);

        if (
          Number.isNaN(start.getTime()) ||
          Number.isNaN(end.getTime()) ||
          end <= start
        ) {
          return errorResult(
            "Invalid event date or time. End time must be after start time.",
          );
        }

        const { oauth2Client } = await createGoogleClient(
          "google_calendar",
          accountEmail,
        );

        const calendar = google.calendar({
          version: "v3",
          auth: oauth2Client,
        });

        const response = await calendar.events.insert({
          calendarId: "primary",

          requestBody: {
            summary,
            description,
            location,

            start: {
              dateTime: startDateTime,
              timeZone,
            },

            end: {
              dateTime: endDateTime,
              timeZone,
            },

            attendees: attendees?.map((email) => ({
              email,
            })),
          },
        });

        return successResult({
          success: true,
          message: "Calendar event created successfully.",
          eventId: response.data.id,
          summary: response.data.summary,
          htmlLink: response.data.htmlLink,
          start: response.data.start,
          end: response.data.end,
        });
      } catch (error) {
        console.error("Create event error:", error.message);

        return errorResult(
          "Unable to create calendar event. Check Google Calendar connection and permissions.",
        );
      }
    },
  );

  // ========================================
  // TOOL 6: READ CALENDAR EVENTS
  // ========================================

  server.registerTool(
    "read.events",
    {
      description:
        "Read upcoming events from the authenticated user's primary Google Calendar. This is a read-only operation.",

      inputSchema: z.object({
        accountEmail: z.string().email().optional(),

        timeMin: z.string().optional(),

        timeMax: z.string().optional(),

        maxResults: z.number().int().min(1).max(50).default(20),
      }),
    },

    async ({ accountEmail, timeMin, timeMax, maxResults }) => {
      try {
        const { oauth2Client } = await createGoogleClient(
          "google_calendar",
          accountEmail,
        );

        const calendar = google.calendar({
          version: "v3",
          auth: oauth2Client,
        });

        const now = new Date();

        const defaultTimeMax = new Date(
          now.getTime() + 7 * 24 * 60 * 60 * 1000,
        );

        const response = await calendar.events.list({
          calendarId: "primary",

          timeMin: timeMin || now.toISOString(),

          timeMax: timeMax || defaultTimeMax.toISOString(),

          maxResults,

          singleEvents: true,

          orderBy: "startTime",
        });

        const events = (response.data.items || []).map((event) => ({
          id: event.id,
          summary: event.summary,
          description: event.description,
          location: event.location,
          status: event.status,
          start: event.start,
          end: event.end,
          htmlLink: event.htmlLink,
          attendees: event.attendees?.map((attendee) => attendee.email),
        }));

        return successResult({
          success: true,
          total: events.length,
          events,
        });
      } catch (error) {
        console.error("Read events error:", error.message);

        return errorResult(
          "Unable to read calendar events. Check Google Calendar connection and permissions.",
        );
      }
    },
  );

  return server;
};

// ==========================================
// 10. START MCP SERVER
// ==========================================

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.error("MCP MongoDB connected.");

    if (!process.env.AGENTFLOW_USER_ID) {
      throw new Error("AGENTFLOW_USER_ID is missing.");
    }

    await serveStdio(createMcpServer);
  } catch (error) {
    console.error("MCP server startup failed:", error.message);

    await mongoose.disconnect().catch(() => {});

    process.exitCode = 1;
  }
};

startServer();
