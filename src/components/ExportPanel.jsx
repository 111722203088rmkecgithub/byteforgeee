// src/components/ExportPanel.jsx
import { useState } from "react";

const TYPE_META = {
  mcq:      { label: "MCQ",      colorVar: "--mcq-color",      bgVar: "--mcq-bg",      borderVar: "--mcq-border"      },
  sql:      { label: "SQL",      colorVar: "--sql-color",      bgVar: "--sql-bg",      borderVar: "--sql-border"      },
  coding:   { label: "Coding",   colorVar: "--coding-color",   bgVar: "--coding-bg",   borderVar: "--coding-border"   },
  aptitude: { label: "Aptitude", colorVar: "--aptitude-color", bgVar: "--aptitude-bg", borderVar: "--aptitude-border" },
  verbal:   { label: "Verbal",   colorVar: "--verbal-color",   bgVar: "--verbal-bg",   borderVar: "--verbal-border"   },
};

export default function ExportPanel({ selectedQuestions, metadata, onDownload, onStartOver, onBack }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const [title, setTitle]     = useState("Quiz Paper");

  async function handleDownload() {
    setLoading(true);
    try {
      await onDownload(selectedQuestions, { ...metadata, title });
      setDone(true);
    } catch (err) {
      alert("PDF generation failed: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const byType = selectedQuestions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    return acc;
  }, {});

  if (done) {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", padding: "0 24px", textAlign: "center" }}>
        <div style={{
          width: 64, height: 64, borderRadius: "50%",
          background: "var(--green-bg)", border: "2px solid var(--green-border)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 24px",
        }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M5 14L11 20L23 8" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", marginBottom: 8 }}>PDF Downloaded</h2>
        <p style={{ color: "var(--text-2)", marginBottom: 32, fontSize: 14 }}>
          Your quiz paper with {selectedQuestions.length} questions has been saved.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button className="btn btn-ghost" onClick={onBack}>Back to Review</button>
          <button className="btn btn-secondary" onClick={handleDownload}>Download Again</button>
          <button className="btn btn-primary" onClick={onStartOver}>Start Over</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "40px 24px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 28, alignItems: "start" }}>

        {/* Left — form */}
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", marginBottom: 6 }}>
            Export as PDF
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--text-2)", marginBottom: 28 }}>
            Review the summary and download your formatted quiz paper.
          </p>

          {/* Title input */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 8 }}>
              Quiz Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%", background: "var(--surface)",
                border: "1px solid var(--border-2)",
                borderRadius: "var(--radius-sm)", padding: "10px 14px",
                color: "var(--text)", fontFamily: "var(--font-body)", fontSize: 14,
                outline: "none", fontWeight: 500,
              }}
            />
          </div>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
            {[
              { label: "Questions", value: selectedQuestions.length },
              { label: "Agents",    value: Object.keys(byType).length },
              { label: "Difficulty",value: metadata?.difficulty || "Mixed" },
            ].map(({ label, value }) => (
              <div key={label} style={{
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--radius)", padding: "14px 16px",
                boxShadow: "var(--shadow-xs)",
              }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "var(--accent)", letterSpacing: "-0.02em" }}>{value}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Breakdown */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>
              Question Breakdown
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {Object.entries(byType).map(([type, count]) => {
                const meta = TYPE_META[type] || { label: type, colorVar: "--text-3", bgVar: "--bg-2", borderVar: "--border" };
                return (
                  <div key={type} style={{
                    padding: "5px 14px", borderRadius: 99,
                    background: `var(${meta.bgVar})`, border: `1px solid var(${meta.borderVar})`,
                    fontSize: 12.5, color: `var(${meta.colorVar})`, fontWeight: 500,
                  }}>
                    {count} {meta.label}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Topics per agent */}
          {metadata?.agentTopics && (
            <div style={{ marginBottom: 28 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>
                Topics Covered
              </div>
              {Object.entries(metadata.agentTopics).map(([agent, config]) => {
                const topics = Array.isArray(config) ? config : (config.topics || []);
                if (!topics.length) return null;
                const meta = TYPE_META[agent];
                return (
                  <div key={agent} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: meta ? `var(${meta.colorVar})` : "var(--text-2)", marginBottom: 5, textTransform: "capitalize" }}>
                      {meta?.label || agent}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {topics.map((t) => (
                        <span key={t} style={{
                          padding: "3px 10px", borderRadius: 99, fontSize: 12,
                          background: "var(--surface)", border: "1px solid var(--border)",
                          color: "var(--text-2)",
                        }}>{t}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-ghost" onClick={onBack}>Back</button>
            <button
              className="btn btn-primary"
              onClick={handleDownload}
              disabled={loading}
              style={{ padding: "11px 28px", fontSize: 14, fontWeight: 600 }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite", display: "inline-block" }}/>
                  Generating...
                </span>
              ) : "Download PDF"}
            </button>
          </div>
        </div>

        {/* Right — PDF preview mockup */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 12 }}>
            Preview
          </div>
          <div style={{
            background: "#fff", borderRadius: "var(--radius)",
            border: "1px solid var(--border)", overflow: "hidden",
            boxShadow: "var(--shadow)",
          }}>
            {/* PDF header */}
            <div style={{ background: "#1c1f35", padding: "16px 20px" }}>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 18, letterSpacing: "-0.01em" }}>QUIZ PAPER</div>
              <div style={{ color: "#8898d8", fontSize: 12, marginTop: 3 }}>{title}</div>
              <div style={{ color: "#5a6890", fontSize: 10, marginTop: 2 }}>Generated: {new Date().toLocaleDateString()}</div>
            </div>
            {/* Stats strip */}
            <div style={{ background: "#f0f2fc", padding: "8px 16px", fontSize: 10.5, color: "#3a4080", borderBottom: "1px solid #e2e5ef" }}>
              Total: {selectedQuestions.length} questions · {metadata?.difficulty || "Mixed"} difficulty
            </div>
            {/* Sample questions */}
            <div style={{ padding: "14px 16px" }}>
              {selectedQuestions.slice(0, 3).map((q, i) => (
                <div key={i} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: i < 2 ? "1px solid #f0f2f8" : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
                    <div style={{ background: "#1c1f35", color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 3 }}>{i + 1}</div>
                    <div style={{ background: TYPE_META[q.type] ? "#e8f2ff" : "#f0f0f0", color: "#2f5fc8", fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 99, textTransform: "uppercase" }}>
                      {q.type}
                    </div>
                  </div>
                  <div style={{ fontSize: 10.5, color: "#1c1f35", fontWeight: 500, lineHeight: 1.4 }}>{q.question?.substring(0, 70)}{q.question?.length > 70 ? "..." : ""}</div>
                </div>
              ))}
              {selectedQuestions.length > 3 && (
                <div style={{ fontSize: 10, color: "#9298b8", textAlign: "center" }}>
                  + {selectedQuestions.length - 3} more questions · Answer key on last page
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
