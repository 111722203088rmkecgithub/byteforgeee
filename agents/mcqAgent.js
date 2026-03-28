// agents/mcqAgent.js
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const MCQ_AGENT_INFO = {
  key: "mcq",
  name: "MCQ Generator Agent",
  emoji: "📝",
  color: "#22c87a",
  description: "Classic multiple choice questions",
};

export async function runMCQAgent(topic, count, difficulty, onProgress) {
  onProgress?.({
    agent: "mcq",
    status: "searching",
    message: `📝 MCQ Agent is researching "${topic}"...`,
  });

  onProgress?.({
    agent: "mcq",
    status: "generating",
    message: `📝 MCQ Agent generating ${count} questions on "${topic}"...`,
  });

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 3000,
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content: `You are an expert MCQ (Multiple Choice Question) generator.
Generate high-quality multiple choice questions on the given topic.

CRITICAL: Return ONLY a raw JSON array. No markdown, no backticks, no explanation.
Your entire response must start with [ and end with ].

Use this exact structure:
[
  {
    "id": "mcq_1",
    "type": "mcq",
    "question": "Question text here?",
    "options": ["A) Option1", "B) Option2", "C) Option3", "D) Option4"],
    "answer": "A) Correct option",
    "explanation": "Why this is correct",
    "difficulty": "easy",
    "topic": "subtopic name"
  }
]`,
      },
      {
        role: "user",
        content: `Generate exactly ${count} ${difficulty || "mixed"} difficulty MCQ questions about: "${topic}".
Cover different aspects of the topic.
CRITICAL: Respond with ONLY the JSON array starting with [ and ending with ]. No other text.`,
      },
    ],
  });

  const text = response.choices[0]?.message?.content || "";
  console.log(`[MCQ Agent] Raw response preview:`, text.substring(0, 200));

  const questions = parseJSON(text);
  console.log(`[MCQ Agent] Parsed ${questions.length} questions`);

  return questions.map((q, i) => ({
    ...q,
    id: `mcq_${Date.now()}_${i}`,
    agentType: "mcq",
    agentName: MCQ_AGENT_INFO.name,
    agentEmoji: MCQ_AGENT_INFO.emoji,
  }));
}

function parseJSON(text) {
  try {
    const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return JSON.parse(clean);
  } catch (e) {
    console.error("[MCQ Agent] JSON parse error:", e.message);
    console.error("[MCQ Agent] Full response:", text);
    return [];
  }
}
