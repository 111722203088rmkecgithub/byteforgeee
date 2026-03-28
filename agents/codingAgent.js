// agents/codingAgent.js
import Groq from "groq-sdk";
import { TavilyClient } from "tavily";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const tavilyClient = new TavilyClient({ apiKey: process.env.TAVILY_API_KEY });

export const CODING_AGENT_INFO = {
  key: "coding",
  name: "Coding Agent",
  emoji: "💻",
  color: "#ff8c42",
  description: "Real platform coding problems",
};

const KNOWN_PLATFORMS = [
  "leetcode", "geeksforgeeks", "hackerrank", "hackerearth",
  "codechef", "codeforces", "interviewbit", "atcoder", "spoj",
];

function normalizePlatform(input) {
  if (!input) return "hackerearth";
  const lower = input.toLowerCase().replace(/\s+/g, "");
  const match = KNOWN_PLATFORMS.find((p) => lower.includes(p) || p.includes(lower));
  if (match) return match;
  console.warn(`[Coding Agent] Unknown platform "${input}" — falling back to hackerearth`);
  return "hackerearth";
}

function getPlatformDisplayName(platform) {
  const names = {
    leetcode:      "LeetCode",
    geeksforgeeks: "GeeksForGeeks",
    hackerrank:    "HackerRank",
    hackerearth:   "HackerEarth",
    codechef:      "CodeChef",
    codeforces:    "Codeforces",
    interviewbit:  "InterviewBit",
    atcoder:       "AtCoder",
    spoj:          "SPOJ",
  };
  return names[platform] || "HackerEarth";
}

function getPlatformStyleGuide(platform) {
  const guides = {
    leetcode: `
- Use LeetCode's exact problem style: clear constraints, 0-indexed arrays, clean function signatures
- Problems should be about arrays, strings, trees, graphs, dynamic programming, or sliding window
- Constraints format: "1 <= nums.length <= 10^5", "0 <= nums[i] <= 10^4"
- Use JavaScript/Python style function signatures
- Focus on algorithmic thinking and optimal time/space complexity`,

    hackerrank: `
- Use HackerRank's exact problem style: function description format with parameter list
- Problems should focus on implementation, data structures, and algorithms
- Include "Function Description" with parameter details and return value
- Use stdin/stdout style examples: first line is n, next n lines are values
- Focus on completeSolution function style`,

    geeksforgeeks: `
- Use GeeksForGeeks exact problem style: concept-heavy with theory explanation
- Problems should cover core CS concepts: BST, sorting, searching, DP, graphs
- Include approach hints and explain why the algorithm works
- Use class-based or function-based solutions typical to GFG
- Add time and space complexity analysis in constraints`,

    codechef: `
- Use CodeChef competitive programming style
- Include time limit (1-2 seconds) and memory limit (256MB) in constraints
- Problems should have multiple test cases: first line T = number of test cases
- Use stdin reading style: read T, then for each test case read input
- Focus on math, number theory, and implementation problems`,

    codeforces: `
- Use Codeforces exact problem style: mathematical and strict
- Include strict constraints with large values: n up to 2*10^5
- Problems should involve math, combinatorics, graph theory, or number theory
- Multiple test cases format with T on first line
- Rating-style problems (800-1600 difficulty range for medium)`,

    interviewbit: `
- Use InterviewBit interview preparation style
- Focus on problems commonly asked in FAANG interviews
- Include hints and expected approach (brute force vs optimal)
- Problems should be practical: arrays, strings, linked lists, trees
- Add follow-up questions or variations in the description`,

    hackerearth: `
- Use HackerEarth problem style: competitive with scoring
- Include problem statement, input format, output format as separate sections
- Problems should be implementation or algorithm focused
- Include sample input/output in exact format
- Add explanation for sample test cases`,

    atcoder: `
- Use AtCoder exact problem style: precise mathematical statements
- Very strict input/output format specification
- Problems involve competitive math, graph algorithms, or DP
- Constraints are very precise: 1 <= N <= 2*10^5
- Include note about 1-indexed vs 0-indexed clearly`,

    spoj: `
- Use SPOJ problem style: classic competitive programming
- Problems are often classic algorithms: shortest path, spanning tree, etc
- Include time limit and memory limit
- Strict input/output format
- Problems end with specific termination condition`,
  };
  return guides[platform] || guides.hackerearth;
}

export async function runCodingAgent(topic, count, difficulty, onProgress, platform) {
  const resolvedPlatform = normalizePlatform(platform);
  const platformName     = getPlatformDisplayName(resolvedPlatform);
  const styleGuide       = getPlatformStyleGuide(resolvedPlatform);

  onProgress?.({ agent: "coding", status: "searching", message: `💻 Searching ${platformName} for "${topic}" problems...` });

  // ── Step 1: HackerEarth API or Tavily fallback ───────────────────────────────
  let searchContext = `Topic: ${topic} on ${platformName}`;

  if (resolvedPlatform === "hackerearth" && process.env.HACKEREARTH_API_KEY) {
    try {
      onProgress?.({ agent: "coding", status: "searching", message: `💻 Fetching real HackerEarth problems for "${topic}"...` });

      const heRes = await fetch(
        `https://www.hackerearth.com/api/v3/practice/problems/?topic=${encodeURIComponent(topic)}&difficulty=${difficulty || "medium"}&limit=6`,
        {
          headers: {
            "client-secret": process.env.HACKEREARTH_API_KEY,
            "Content-Type": "application/json",
          },
        }
      );

      if (heRes.ok) {
        const heData = await heRes.json();
        if (heData.data?.length > 0) {
          searchContext = heData.data.map((p) =>
            `Problem ID: ${p.problem_id || p.slug}
Title: ${p.name}
Difficulty: ${p.difficulty_name}
Tags: ${p.tags?.join(", ")}
URL: ${p.problem_url}
Description: ${p.description?.substring(0, 500) || ""}`
          ).join("\n---\n");
          console.log(`[Coding Agent] HackerEarth API OK — ${heData.data.length} real problems fetched`);
          onProgress?.({ agent: "coding", status: "searching", message: `💻 Fetched ${heData.data.length} real HackerEarth problems!` });
        }
      }
    } catch (err) {
      console.warn(`[Coding Agent] HackerEarth API failed, falling back to Tavily:`, err.message);
      try {
        const result = await tavilyClient.search(
          `HackerEarth ${topic} ${difficulty || "medium"} coding problem`,
          { maxResults: 6, searchDepth: "advanced" }
        );
        if (result.results?.length > 0) {
          searchContext = result.results
            .map((r) => `Title: ${r.title}\n${r.content?.substring(0, 400)}`)
            .join("\n---\n");
        }
      } catch (e) {
        console.warn(`[Coding Agent] Tavily fallback also failed:`, e.message);
      }
    }
  } else {
    // All other platforms — use Tavily
    try {
      const result = await tavilyClient.search(
        `${platformName} ${topic} ${difficulty || "medium"} problem solution explanation`,
        { maxResults: 6, searchDepth: "advanced" }
      );
      if (result.results?.length > 0) {
        searchContext = result.results
          .map((r) => `Title: ${r.title}\nURL: ${r.url}\n${r.content?.substring(0, 400)}`)
          .join("\n---\n");
        console.log(`[Coding Agent] Tavily search OK — ${result.results.length} results for ${platformName}`);
      }
    } catch (err) {
      console.warn(`[Coding Agent] Web search failed:`, err.message);
    }
  }

  onProgress?.({ agent: "coding", status: "generating", message: `💻 Generating ${count} authentic ${platformName} problems on "${topic}"...` });

  // ── Step 2: Groq call with platform-specific style guide ────────────────────
  const prompt = `You are a coding problem expert who specializes in ${platformName} problems.
Generate exactly ${count} coding problems about "${topic}" that match the EXACT style, format, and difficulty of ${platformName}.

PLATFORM STYLE GUIDE FOR ${platformName.toUpperCase()}:
${styleGuide}

Use this web research from ${platformName} to understand real problem patterns:
${searchContext}

CRITICAL RULES:
1. Match ${platformName}'s EXACT problem format and writing style
2. Difficulty must be: ${difficulty || "medium"}
3. Problems must feel like they came directly from ${platformName}
4. Use realistic constraints matching ${platformName}'s typical values
5. starterCode must be a single line string only — no real newlines

Return ONLY a valid JSON array. Start with [ end with ]. No markdown, no backticks, no text outside the array.

[
  {
    "id": "c1",
    "type": "coding",
    "platform": "${platformName}",
    "question": "Exact ${platformName}-style problem title",
    "description": "Problem description matching ${platformName} writing style exactly.",
    "functionalRequirements": "What the function must compute and return, in ${platformName} style.",
    "constraints": "Constraints matching ${platformName} format exactly",
    "inputFormat": "Input format description matching ${platformName} style",
    "outputFormat": "Output format description matching ${platformName} style",
    "examples": [
      { "label": "Example 1", "input": "realistic input matching ${platformName}", "output": "correct output", "explanation": "Clear explanation matching ${platformName} style." },
      { "label": "Example 2", "input": "edge case input", "output": "correct output", "explanation": "Why this edge case works." },
      { "label": "Example 3", "input": "complex case input", "output": "correct output", "explanation": "Explanation of complex case." }
    ],
    "starterCode": "function solve(input) { // your code here }",
    "difficulty": "${difficulty || "medium"}",
    "topic": "${topic}"
  }
]

Generate ${count} authentic ${platformName} problems now. Output ONLY the JSON array:`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 4096,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content: `You are an expert at ${platformName} coding problems. You generate problems that perfectly match ${platformName}'s exact style, format, difficulty level, and constraints. Output only valid JSON arrays. Never use markdown. Never add text outside JSON. In string values never use real newline characters — always use \\n.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const text = response.choices[0]?.message?.content || "";
    console.log(`[Coding Agent] Response preview:\n`, text.substring(0, 400));

    const questions = parseJSON(text);
    console.log(`[Coding Agent] Parsed ${questions.length} ${platformName} questions`);

    if (questions.length === 0) {
      console.error(`[Coding Agent] PARSE FAILED. Full response:\n`, text);
    }

    onProgress?.({
      agent: "coding",
      status: "done",
      message: `💻 Coding Agent generated ${questions.length} ${platformName} questions!`,
      count: questions.length,
    });

    return questions.map((q, i) => ({
      ...q,
      id:         `coding_${Date.now()}_${i}`,
      agentType:  "coding",
      agentName:  CODING_AGENT_INFO.name,
      agentEmoji: CODING_AGENT_INFO.emoji,
      platform:   platformName,
    }));

  } catch (err) {
    console.error(`[Coding Agent] Groq call failed:`, err.message);
    onProgress?.({ agent: "coding", status: "error", message: `❌ Coding Agent failed: ${err.message}` });
    return [];
  }
}

// ── Fix literal newlines inside JSON string values ────────────────────────────
function fixLiteralNewlines(str) {
  let result   = "";
  let inString = false;
  let escaped  = false;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (escaped)          { result += char; escaped = false; continue; }
    if (char === "\\")    { escaped = true; result += char;  continue; }
    if (char === '"')     { inString = !inString; result += char; continue; }
    if (inString && char === "\n") { result += "\\n"; continue; }
    if (inString && char === "\r") { result += "\\r"; continue; }
    if (inString && char === "\t") { result += "\\t"; continue; }
    result += char;
  }
  return result;
}

// ── Parse JSON safely from Groq response ─────────────────────────────────────
function parseJSON(text) {
  try {
    let clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    clean = fixLiteralNewlines(clean);
    const start = clean.indexOf("[");
    const end   = clean.lastIndexOf("]");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(clean.substring(start, end + 1));
    }
    return JSON.parse(clean);
  } catch (e) {
    console.error("[Coding Agent] JSON parse error:", e.message);
    console.error("[Coding Agent] First 500 chars:", text.substring(0, 500));
    return [];
  }
}
