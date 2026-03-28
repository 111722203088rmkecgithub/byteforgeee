// src/App.jsx
import { useState } from "react";
import "./styles/global.css";
import ConfigurePanel  from "./components/ConfigurePanel";
import GeneratingPanel from "./components/GeneratingPanel";
import ReviewPanel     from "./components/ReviewPanel";
import ExportPanel     from "./components/ExportPanel";
import StepIndicator   from "./components/StepIndicator";
import { useGeneration } from "./hooks/useGeneration";

export default function App() {
  const [step, setStep]               = useState("configure");
  const [config, setConfig]           = useState(null);
  const [finalQuestions, setFinalQuestions] = useState([]);

  const { state, progress, questions, stats, error, generate, reset, downloadPDF } = useGeneration();

  async function handleStart(params) {
    setConfig(params);
    setStep("generate");
    await generate(params);
  }

  function handleGoReview() { setStep("review"); }

  function handleFinalize(selected) {
    setFinalQuestions(selected);
    setStep("export");
  }

  function handleStartOver() {
    reset();
    setStep("configure");
    setConfig(null);
    setFinalQuestions([]);
  }

  const selectedAgents = config
    ? Object.keys(config.agentTopics || {})
    : [];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>

      {/* Top navigation */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        boxShadow: "var(--shadow-xs)",
      }}>
        <div style={{
          maxWidth: 1100, margin: "0 auto",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          height: 58, padding: "0 24px",
        }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: "var(--radius-sm)",
              background: "var(--accent-light)", border: "1px solid var(--accent-mid)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="5" height="5" rx="1.5" fill="var(--accent)"/>
                <rect x="9" y="2" width="5" height="5" rx="1.5" fill="var(--accent)" opacity="0.6"/>
                <rect x="2" y="9" width="5" height="5" rx="1.5" fill="var(--accent)" opacity="0.6"/>
                <rect x="9" y="9" width="5" height="5" rx="1.5" fill="var(--accent)" opacity="0.3"/>
              </svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", letterSpacing: "-0.02em" }}>
              QuizForge
            </span>
            <span style={{
              fontSize: 10, fontWeight: 600, color: "var(--accent-text)",
              background: "var(--accent-light)", border: "1px solid var(--accent-mid)",
              padding: "2px 7px", borderRadius: 99, letterSpacing: "0.04em",
            }}>AI</span>
          </div>

          {/* Step indicator */}
          <StepIndicator currentStep={step} />

          {/* Right status */}
          <div style={{ minWidth: 120, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
            {state === "generating" && (
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--green)", animation: "blink 1.2s ease infinite" }} />
                <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 500 }}>Processing</span>
              </div>
            )}
            {state === "done" && step !== "configure" && (
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                {questions.length} questions ready
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main>
        {step === "configure" && <ConfigurePanel onStart={handleStart} />}

        {step === "generate" && (
          <div>
            <GeneratingPanel progress={progress} state={state} selectedAgents={selectedAgents} />

            {/* Done CTA */}
            {state === "done" && (
              <div style={{
                maxWidth: 560, margin: "0 auto 48px",
                background: "var(--surface)", border: "1px solid var(--green-border)",
                borderRadius: "var(--radius-lg)", padding: "28px 32px",
                textAlign: "center", boxShadow: "var(--shadow)",
                animation: "fadeUp 0.35s ease forwards",
              }}>
                <div style={{
                  width: 52, height: 52, borderRadius: "50%",
                  background: "var(--green-bg)", border: "2px solid var(--green-border)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px",
                }}>
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <path d="M4 11L8.5 15.5L18 6" stroke="var(--green)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", marginBottom: 6 }}>
                  {questions.length} Questions Generated
                </h3>
                <p style={{ fontSize: 13.5, color: "var(--text-2)", marginBottom: 22 }}>
                  All agents completed successfully. Review and select the questions for your quiz.
                </p>
                {stats && (
                  <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 22 }}>
                    {Object.entries(stats.byAgent).map(([key, count]) =>
                      count > 0 ? (
                        <span key={key} style={{
                          padding: "3px 12px", borderRadius: 99, fontSize: 12,
                          background: "var(--bg-2)", border: "1px solid var(--border)",
                          color: "var(--text-2)", fontWeight: 500,
                        }}>
                          {count} {key}
                        </span>
                      ) : null
                    )}
                  </div>
                )}
                <button className="btn btn-primary" onClick={handleGoReview} style={{ padding: "11px 32px", fontSize: 14, fontWeight: 600 }}>
                  Review Questions
                </button>
              </div>
            )}

            {state === "error" && (
              <div style={{
                maxWidth: 480, margin: "0 auto 48px",
                background: "var(--red-bg)", border: "1px solid #f0b8b8",
                borderRadius: "var(--radius)", padding: 24, textAlign: "center",
              }}>
                <p style={{ color: "var(--red)", marginBottom: 14, fontSize: 13.5 }}>Generation failed. Please try again.</p>
                <button className="btn btn-secondary" onClick={handleStartOver}>Start Over</button>
              </div>
            )}
          </div>
        )}

        {step === "review" && (
          <ReviewPanel
            questions={questions}
            stats={stats}
            onFinalize={handleFinalize}
            onRegenerate={() => { reset(); setStep("configure"); }}
          />
        )}

        {step === "export" && (
          <ExportPanel
            selectedQuestions={finalQuestions}
            metadata={config}
            onDownload={downloadPDF}
            onBack={() => setStep("review")}
            onStartOver={handleStartOver}
          />
        )}
      </main>
    </div>
  );
}
