// agents/aptitudeAgent.js
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const APTITUDE_AGENT_INFO = {
  key: "aptitude",
  name: "Aptitude Agent",
  emoji: "🧮",
  color: "#a855f7",
  description: "Quantitative & logical reasoning",
};

export async function runAptitudeAgent(topic, count, difficulty, onProgress) {
  onProgress?.({
    agent: "aptitude",
    status: "searching",
    message: `🧮 Aptitude Agent is researching "${topic}"...`,
  });

  onProgress?.({
    agent: "aptitude",
    status: "generating",
    message: `🧮 Aptitude Agent generating ${count} questions on "${topic}"...`,
  });

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 3000,
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content: `You are an expert aptitude and reasoning question generator.
Generate quantitative aptitude, logical reasoning, and mathematical questions
commonly used in competitive exams like CAT, GRE, GMAT, and placement tests.

CRITICAL: Return ONLY a raw JSON array. No markdown, no backticks, no explanation.
Your entire response must start with [ and end with ].

Use this exact structure:
[
  {
    "id": "apt_1",
    "type": "aptitude",
    "question": "If a train travels 360 km in 4 hours, what is its speed in m/s?",
    "options": ["A) 20 m/s", "B) 25 m/s", "C) 30 m/s", "D) 35 m/s"],
    "answer": "B) 25 m/s",
    "explanation": "Speed = 360/4 = 90 km/h. Convert: 90 × 1000/3600 = 25 m/s",
    "difficulty": "easy",
    "topic": "Speed, Distance & Time"
  }
]`,
      },
      {
        role: "user",
        content: `Generate exactly ${count} ${difficulty || "mixed"} difficulty aptitude questions about: "${topic}".
Include step-by-step explanations for each answer.
CRITICAL: Respond with ONLY the JSON array starting with [ and ending with ]. No other text.`,
      },
    ],
  });

  const text = response.choices[0]?.message?.content || "";
  console.log(`[Aptitude Agent] Raw response preview:`, text.substring(0, 200));

  const questions = parseJSON(text);
  console.log(`[Aptitude Agent] Parsed ${questions.length} questions`);

  return questions.map((q, i) => ({
    ...q,
    id: `aptitude_${Date.now()}_${i}`,
    agentType: "aptitude",
    agentName: APTITUDE_AGENT_INFO.name,
    agentEmoji: APTITUDE_AGENT_INFO.emoji,
  }));
}

function parseJSON(text) {
  try {
    const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return JSON.parse(clean);
  } catch (e) {
    console.error("[Aptitude Agent] JSON parse error:", e.message);
    console.error("[Aptitude Agent] Full response:", text);
    return [];
  }
}
