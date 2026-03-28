// agents/orchestratorAgent.js
import 'dotenv/config';
import { runMCQAgent,      MCQ_AGENT_INFO      } from './mcqAgent.js';
import { runSQLAgent,      SQL_AGENT_INFO      } from './sqlAgent.js';
import { runCodingAgent,   CODING_AGENT_INFO   } from './codingAgent.js';
import { runAptitudeAgent, APTITUDE_AGENT_INFO } from './aptitudeAgent.js';
import { runVerbalAgent,   VERBAL_AGENT_INFO   } from './verbalAgent.js';

// ─── Agent Registry ───────────────────────────────────────────────────────────
export const AGENT_REGISTRY = {
  mcq:      { info: MCQ_AGENT_INFO,      runner: runMCQAgent      },
  sql:      { info: SQL_AGENT_INFO,      runner: runSQLAgent      },
  coding:   { info: CODING_AGENT_INFO,   runner: runCodingAgent   },
  aptitude: { info: APTITUDE_AGENT_INFO, runner: runAptitudeAgent },
  verbal:   { info: VERBAL_AGENT_INFO,   runner: runVerbalAgent   },
};

export const SUB_AGENTS = Object.fromEntries(
  Object.entries(AGENT_REGISTRY).map(([key, { info }]) => [key, info])
);

// ─── Main Orchestrator ────────────────────────────────────────────────────────
// agentTopics shape:
// {
//   mcq:      { topics: ["React", "OOP"] },
//   sql:      { topics: ["Joins"] },
//   coding:   { topics: ["Binary Trees"], platform: "leetcode" },
//   aptitude: { topics: ["Percentages"] },
//   verbal:   { topics: ["Vocabulary"] }
// }
export async function orchestrateAgents(
  { agentTopics, questionsPerTopic, difficulty },
  onProgress
) {
  onProgress?.({
    agent: "orchestrator",
    status: "start",
    message: "🤖 Orchestrator coordinating all agents...",
  });

  const perTopicCount = questionsPerTopic || 3;
  const allResults = [];
  const errors = [];

  // Build flat task list
  const tasks = [];
  for (const [agentKey, config] of Object.entries(agentTopics)) {
    const agentEntry = AGENT_REGISTRY[agentKey];
    if (!agentEntry) {
      console.warn(`[Orchestrator] Unknown agent: "${agentKey}" — skipping`);
      continue;
    }

    // Support both old format (array) and new format (object with topics + platform)
    const topics = Array.isArray(config) ? config : (config.topics || []);
    const platform = Array.isArray(config) ? null : (config.platform || null);

    for (const topic of topics) {
      if (topic.trim()) {
        tasks.push({
          agentKey,
          topic: topic.trim(),
          runner: agentEntry.runner,
          platform,
        });
      }
    }
  }

  onProgress?.({
    agent: "orchestrator",
    status: "topic",
    message: `📋 ${tasks.length} tasks queued — dispatching to agents in parallel...`,
  });

  console.log(`[Orchestrator] Tasks:`, tasks.map(t => `${t.agentKey}:${t.topic}${t.platform ? `@${t.platform}` : ''}`));

  // Dispatch ALL tasks concurrently
  const settled = await Promise.allSettled(
    tasks.map(async ({ agentKey, topic, runner, platform }) => {
      onProgress?.({
        agent: agentKey,
        status: "topic",
        message: `📚 Dispatching ${agentKey} → "${topic}"${platform ? ` [${platform}]` : ""}`,
      });
      try {
        // Pass platform only to coding agent (4th positional arg)
        return await runner(topic, perTopicCount, difficulty, onProgress, platform);
      } catch (err) {
        errors.push({ agent: agentKey, topic, error: err.message });
        onProgress?.({
          agent: agentKey,
          status: "error",
          message: `❌ ${agentKey} failed on "${topic}": ${err.message}`,
        });
        return [];
      }
    })
  );

  settled.forEach((r) => {
    if (r.status === "fulfilled") allResults.push(...r.value);
  });

  const activeAgentKeys = [...new Set(tasks.map(t => t.agentKey))];

  onProgress?.({
    agent: "orchestrator",
    status: "complete",
    message: `✅ All agents complete! Generated ${allResults.length} total questions.`,
    total: allResults.length,
  });

  return {
    questions: allResults,
    errors,
    stats: {
      total: allResults.length,
      byAgent: activeAgentKeys.reduce((acc, key) => {
        acc[key] = allResults.filter((q) => q.agentType === key).length;
        return acc;
      }, {}),
    },
  };
}
