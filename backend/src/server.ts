// backend/src/server.ts
import express from "express";
import http from "http";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { WebSocketServer } from "ws";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

// --- Express Setup
const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Gemini test endpoint
app.get("/api/test-gemini", async (_req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing GEMINI_API_KEY" });

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent("Say hi Gemini!");
    return res.json({ reply: result.response.text() });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/complete - Gemini proxy
app.post("/api/complete", async (req, res) => {
  try {
    const { context, cursor, language } = req.body ?? {};
    if (!context || typeof context !== "string") return res.status(400).json({ error: "Missing context" });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing GEMINI_API_KEY" });

    const window = 2000;
    const ctx = context.slice(-window);

    const prompt = `
You are a helpful programming assistant. Given the code context and cursor position, return a JSON array (only JSON) of up to 6 completion suggestions.
Each suggestion must have: label, insertText, detail.
Language: ${language ?? "javascript"}
Cursor: ${typeof cursor === "number" ? cursor : "unknown"}

Code:
\`\`\`
${ctx}
\`\`\`

Return ONLY JSON:
[
  {"label":"...", "insertText":"...", "detail":"..."}
]
`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const raw = result.response.text();

    let suggestions: any[] = [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        suggestions = parsed.map((s: any) => ({
          label: String(s.label ?? s.insertText ?? "").slice(0, 120),
          insertText: String(s.insertText ?? ""),
          detail: String(s.detail ?? "")
        }));
      }
    } catch {
      // fallback
      suggestions = raw.split("\n").filter(Boolean).slice(0, 6).map((l) => ({
        label: l.slice(0, 80),
        insertText: l,
        detail: "generated fallback"
      }));
    }

    res.json({ suggestions });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// --- WebSocket Setup
let setupWSConnection: any;
try {
  // works for y-websocket v1.5+
  setupWSConnection = require("y-websocket/bin/utils").setupWSConnection;
} catch (e) {
  console.warn("setupWSConnection not found. WebSocket collaboration will not work.");
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

function extractRoom(reqUrl: string | undefined) {
  const defaultRoom = "default-room";
  if (!reqUrl) return defaultRoom;
  try {
    const [path, query] = reqUrl.split("?");
    if (query) {
      const params = new URLSearchParams(query);
      if (params.has("room")) return params.get("room") || defaultRoom;
    }
    if (path && path !== "/") return path.startsWith("/") ? path.slice(1) : path;
  } catch {}
  return defaultRoom;
}

wss.on("connection", (ws, req) => {
  const room = extractRoom(req.url);
  console.log("🔗 New WebSocket connection in room:", room);

  if (!setupWSConnection) return ws.close(1011, "WebSocket Yjs setup missing");

  try {
    setupWSConnection(ws, req, { docName: room });
  } catch (err) {
    console.error("WS setup error:", err);
    try { ws.close(1011, "server error"); } catch {}
  }
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
