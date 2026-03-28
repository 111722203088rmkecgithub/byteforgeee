// agents/sqlAgent.js
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const SQL_AGENT_INFO = {
  key: "sql",
  name: "SQL Agent",
  emoji: "🗄️",
  color: "#4f7bff",
  description: "Database & query questions",
};

export async function runSQLAgent(topic, count, difficulty, onProgress) {
  onProgress?.({
    agent: "sql",
    status: "searching",
    message: `🗄️ SQL Agent is researching "${topic}"...`,
  });

  onProgress?.({
    agent: "sql",
    status: "generating",
    message: `🗄️ SQL Agent generating ${count} questions on "${topic}"...`,
  });

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 3000,
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content: `You are an expert SQL question generator.
Generate SQL questions covering query writing, optimization, joins, indexes, and concepts.

CRITICAL: Return ONLY a raw JSON array. No markdown, no backticks, no explanation.
Your entire response must start with [ and end with ].

Use this exact structure:
[
  {
    "id": "sql_1",
    "type": "sql",
    "question": "SQL question text?",
    "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
    "answer": "A) correct",
    "codeSnippet": "SELECT * FROM employees WHERE dept = 'HR';",
    "explanation": "Explanation of the correct answer",
    "difficulty": "medium",
    "topic": "subtopic"
  }
]`,
      },
      {
        role: "user",
        content: `Generate exactly ${count} ${difficulty || "mixed"} difficulty SQL questions about: "${topic}".
Include practical SQL code snippets where relevant.
CRITICAL: Respond with ONLY the JSON array starting with [ and ending with ]. No other text.`,
      },
    ],
  });

  const text = response.choices[0]?.message?.content || "";
  console.log(`[SQL Agent] Raw response preview:`, text.substring(0, 200));

  const questions = parseJSON(text);
  console.log(`[SQL Agent] Parsed ${questions.length} questions`);

  return questions.map((q, i) => ({
    ...q,
    id: `sql_${Date.now()}_${i}`,
    agentType: "sql",
    agentName: SQL_AGENT_INFO.name,
    agentEmoji: SQL_AGENT_INFO.emoji,
  }));
}

function parseJSON(text) {
  try {
    const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return JSON.parse(clean);
  } catch (e) {
    console.error("[SQL Agent] JSON parse error:", e.message);
    console.error("[SQL Agent] Full response:", text);
    return [];
  }
}
