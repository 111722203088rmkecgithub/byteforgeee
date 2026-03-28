// agents/verbalAgent.js
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const VERBAL_AGENT_INFO = {
  key: "verbal",
  name: "Verbal Agent",
  emoji: "🗣️",
  color: "#f59e0b",
  description: "Verbal & language ability questions",
};

// Verbal question subtypes
const VERBAL_TYPES = [
  "Sentence Completion",
  "Error Spotting",
  "Synonym",
  "Antonym",
  "Para Jumble",
  "Idioms and Phrases",
  "One Word Substitution",
  "Sentence Improvement",
  "Spoken English",
  "Reading Comprehension",
];

export async function runVerbalAgent(topic, count, difficulty, onProgress) {
  onProgress?.({
    agent: "verbal",
    status: "searching",
    message: `🗣️ Verbal Agent preparing "${topic}" questions...`,
  });

  onProgress?.({
    agent: "verbal",
    status: "generating",
    message: `🗣️ Verbal Agent generating ${count} verbal questions on "${topic}"...`,
  });

  // Step 1 — Generate question content in plain text
  const contentResponse = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 1500,
    temperature: 0.8,
    messages: [
      {
        role: "user",
        content: `Create ${count} verbal ability questions about "${topic}" for English language testing.

Mix different types: Sentence Completion, Error Spotting, Synonyms, Antonyms, Para Jumbles, Idioms, One Word Substitution, Sentence Improvement, Spoken English scenarios.

For each question write:
- Type (e.g. Sentence Completion)
- The question text
- 4 options (A, B, C, D)
- Correct answer
- Explanation
- A hint

Write them as plain numbered text. Be creative and use real English language scenarios.`,
      },
    ],
  });

  const content = contentResponse.choices[0]?.message?.content || "";
  console.log(`[Verbal Agent] Content generated, converting to JSON...`);

  // Step 2 — Convert to strict JSON
  const jsonResponse = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 3000,
    temperature: 0.2,
    messages: [
      {
        role: "user",
        content: `Convert these verbal questions into a JSON array.

QUESTIONS:
${content}

OUTPUT RULES:
- Return ONLY a JSON array
- No markdown, no backticks, no explanation  
- Start with [ end with ]
- Each object must have ALL these exact fields:

{
  "id": "verbal_1",
  "type": "verbal",
  "subType": "Sentence Completion",
  "question": "She spoke with such ________ that everyone was captivated.",
  "options": ["A) monotony", "B) eloquence", "C) brevity", "D) ambiguity"],
  "answer": "B) eloquence",
  "explanation": "Eloquence means the ability to speak persuasively. The sentence describes captivating speech.",
  "hint": "Think about a word that describes impressive, persuasive speech.",
  "difficulty": "${difficulty || "medium"}",
  "topic": "${topic}"
}

subType must be one of: Sentence Completion, Error Spotting, Synonym, Antonym, Para Jumble, Idioms and Phrases, One Word Substitution, Sentence Improvement, Spoken English, Reading Comprehension

Now output the JSON array for all ${count} questions. Start with [ and end with ].`,
      },
    ],
  });

  const text = jsonResponse.choices[0]?.message?.content || "";
  console.log(`[Verbal Agent] JSON response preview:`, text.substring(0, 300));

  const questions = parseJSON(text);
  console.log(`[Verbal Agent] Parsed ${questions.length} questions`);

  if (questions.length === 0) {
    console.error(`[Verbal Agent] Parse FAILED. Full response:\n`, text);
  }

  return questions.map((q, i) => ({
    ...q,
    id: `verbal_${Date.now()}_${i}`,
    agentType: "verbal",
    agentName: VERBAL_AGENT_INFO.name,
    agentEmoji: VERBAL_AGENT_INFO.emoji,
  }));
}

function parseJSON(text) {
  try {
    let clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();

    const start = clean.indexOf("[");
    const end = clean.lastIndexOf("]");
    if (start !== -1 && end !== -1 && end > start) {
      const jsonStr = clean.substring(start, end + 1);
      return JSON.parse(jsonStr);
    }

    return JSON.parse(clean);
  } catch (e) {
    console.error("[Verbal Agent] JSON parse error:", e.message);
    console.error("[Verbal Agent] Full response:", text);
    return [];
  }
}
