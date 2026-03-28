// routes/api.js
import express from "express";
import { orchestrateAgents, SUB_AGENTS } from "../agents/orchestratorAgent.js";
import { generateQuizPDF } from "../utils/pdfGenerator.js";
import { v4 as uuidv4 } from "uuid";

const router = express.Router();

// In-memory session store (use Redis in production)
const sessions = new Map();

// ── GET /api/agents ───────────────────────────────────────────────────────────
router.get("/agents", (req, res) => {
  const agents = Object.entries(SUB_AGENTS).map(([key, val]) => ({
    key,
    name: val.name,
    emoji: val.emoji,
  }));
  res.json({ agents });
});

// ── POST /api/generate — SSE stream ──────────────────────────────────────────
// Body: { agentTopics: { mcq: ["React","JS"], sql: ["Joins"], coding: ["Trees"] },
//         questionsPerTopic: 3, difficulty: "mixed" }
router.post("/generate", async (req, res) => {
  const { agentTopics, questionsPerTopic = 3, difficulty = "mixed" } = req.body;

  if (!agentTopics || typeof agentTopics !== "object") {
    return res.status(400).json({ error: "agentTopics object is required" });
  }

  const hasAtLeastOne = Object.values(agentTopics).some(
    (arr) => Array.isArray(arr) && arr.some((t) => t.trim())
  );
  if (!hasAtLeastOne) {
    return res.status(400).json({ error: "At least one agent must have topics" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  const sessionId = uuidv4();

  function send(event, data) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  send("session", { sessionId });

  try {
    const result = await orchestrateAgents(
      { agentTopics, questionsPerTopic, difficulty },
      (progress) => send("progress", progress)
    );

    sessions.set(sessionId, {
      questions: result.questions,
      metadata: { agentTopics, difficulty },
      createdAt: Date.now(),
    });

    send("complete", {
      sessionId,
      total: result.questions.length,
      stats: result.stats,
      questions: result.questions,
    });
  } catch (err) {
    send("error", { message: err.message });
  } finally {
    res.end();
  }
});

// ── POST /api/pdf ─────────────────────────────────────────────────────────────
router.post("/pdf", async (req, res) => {
  const { questions, metadata } = req.body;
  if (!questions?.length) {
    return res.status(400).json({ error: "No questions provided" });
  }
  try {
    const pdfBytes = await generateQuizPDF(questions, metadata);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="quiz_${Date.now()}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/session/:id ──────────────────────────────────────────────────────
router.get("/session/:id", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) return res.status(404).json({ error: "Session not found" });
  res.json(session);
});

export default router;
