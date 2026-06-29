import { useState, useRef, useCallback } from "react";

/* ── helpers ── */
function sentimentChip(s) {
  const map = {
    positive: "chip-green",
    neutral:  "chip-blue",
    tense:    "chip-red",
  };
  return map[s] || "chip-blue";
}

function meetingTypeChip(t) {
  const map = {
    standup:       "chip-purple",
    planning:      "chip-yellow",
    retrospective: "chip-blue",
    general:       "chip-blue",
  };
  return map[t] || "chip-purple";
}

function exportJSON(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "meeting-summary.json";
  a.click();
  URL.revokeObjectURL(url);
}

/* ── sub-components ── */
function Spinner() {
  return <span className="spinner" aria-label="Loading" />;
}

function ErrorBanner({ msg }) {
  if (!msg) return null;
  return (
    <div className="error-banner" role="alert">
      <span>⚠️</span>
      <span>{msg}</span>
    </div>
  );
}

function DecisionsList({ decisions }) {
  if (!decisions?.length) return <p className="empty-state">No decisions recorded.</p>;
  return (
    <ul className="result-list">
      {decisions.map((d, i) => <li key={i}>{d}</li>)}
    </ul>
  );
}

function ActionItemsTable({ items }) {
  if (!items?.length) return <p className="empty-state">No action items identified.</p>;
  return (
    <table className="action-table">
      <thead>
        <tr>
          <th>Owner</th>
          <th>Task</th>
          <th>Due</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, i) => (
          <tr key={i}>
            <td><span className="owner-badge">{item.owner || "—"}</span></td>
            <td>{item.task}</td>
            <td><span className="due-date">{item.due_date || "—"}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OpenQuestions({ questions }) {
  if (!questions?.length) return <p className="empty-state">No open questions.</p>;
  return (
    <ul className="result-list">
      {questions.map((q, i) => <li key={i}>{q}</li>)}
    </ul>
  );
}

function MetaStrip({ data }) {
  return (
    <div className="meta-strip fade-up">
      <div className="meta-item">
        <div className="meta-label">Meeting Type</div>
        <div className="meta-value">
          <span className={`chip ${meetingTypeChip(data.meeting_type)}`}>
            {data.meeting_type ?? "—"}
          </span>
        </div>
      </div>

      <div className="meta-item">
        <div className="meta-label">Sentiment</div>
        <div className="meta-value">
          <span className={`chip ${sentimentChip(data.sentiment)}`}>
            {data.sentiment ?? "—"}
          </span>
        </div>
      </div>

      <div className="meta-item">
        <div className="meta-label">Est. Attendees</div>
        <div className="meta-value">
          {data.attendee_count_estimate > 0 ? `${data.attendee_count_estimate} people` : "Unknown"}
        </div>
      </div>

      <div className="meta-item">
        <div className="meta-label">Key Topics</div>
        <div className="topics-wrap" style={{ marginTop: 4 }}>
          {data.key_topics?.length
            ? data.key_topics.map((t, i) => (
                <span key={i} className="chip chip-purple">{t}</span>
              ))
            : <span className="empty-state">—</span>
          }
        </div>
      </div>
    </div>
  );
}

function Results({ data, onReset }) {
  return (
    <div className="results-section">
      <div className="results-header">
        <h2>📊 Meeting Summary</h2>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => exportJSON(data)}>
            ⬇ Export JSON
          </button>
          <button className="btn btn-secondary" onClick={onReset}>
            ↩ New Meeting
          </button>
        </div>
      </div>

      {/* Hero paragraph */}
      <div className="summary-hero fade-up">
        <div className="summary-hero-label">✦ Summary</div>
        <p>{data.one_paragraph_summary || "No summary available."}</p>
      </div>

      {/* Meta chips */}
      <MetaStrip data={data} />

      {/* Main grid */}
      <div className="results-grid">
        <div className="result-card fade-up">
          <div className="result-card-header">
            <span>✅</span> Decisions
            <span style={{ marginLeft: "auto", fontWeight: 400, fontSize: "0.78rem", color: "var(--text-muted)", textTransform: "none", letterSpacing: 0 }}>
              {data.decisions?.length ?? 0} items
            </span>
          </div>
          <DecisionsList decisions={data.decisions} />
        </div>

        <div className="result-card fade-up">
          <div className="result-card-header">
            <span>❓</span> Open Questions
            <span style={{ marginLeft: "auto", fontWeight: 400, fontSize: "0.78rem", color: "var(--text-muted)", textTransform: "none", letterSpacing: 0 }}>
              {data.open_questions?.length ?? 0} items
            </span>
          </div>
          <OpenQuestions questions={data.open_questions} />
        </div>
      </div>

      {/* Action items — full width */}
      <div className="result-card fade-up">
        <div className="result-card-header">
          <span>🎯</span> Action Items
          <span style={{ marginLeft: "auto", fontWeight: 400, fontSize: "0.78rem", color: "var(--text-muted)", textTransform: "none", letterSpacing: 0 }}>
            {data.action_items?.length ?? 0} tasks
          </span>
        </div>
        <ActionItemsTable items={data.action_items} />
      </div>
    </div>
  );
}

/* ── AudioUploadTab ── */
function AudioUploadTab({ onSummary }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState("idle"); // idle | transcribing | summarising | done
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef();

  const handleFile = (f) => {
    setError("");
    setFile(f);
    setStep("idle");
    setTranscript("");
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const handleTranscribe = async () => {
    if (!file) return;
    setError("");
    setStep("transcribing");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/transcribe", { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setTranscript(data.transcript || "");
      setStep("ready");
    } catch (e) {
      setError(e.message);
      setStep("idle");
    }
  };

  const handleSummarise = async () => {
    if (!transcript) return;
    setError("");
    setStep("summarising");
    try {
      const res = await fetch("/summarise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setStep("done");
      onSummary(data);
    } catch (e) {
      setError(e.message);
      setStep("ready");
    }
  };

  const isBusy = step === "transcribing" || step === "summarising";

  return (
    <div className="card">
      <div className="card-title">🎙️ Audio Upload</div>

      <div
        className={`drop-zone${dragging ? " dragging" : ""}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        aria-label="Click or drag to upload audio"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.ogg,.flac,.webm,.mp4"
          onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
        />
        <span className="drop-zone-icon">🎵</span>
        <p>Drag &amp; drop an audio file here, or click to browse</p>
        <p className="formats">MP3 · WAV · M4A · OGG · FLAC · WebM · MP4</p>
      </div>

      {file && (
        <div className="file-selected">
          <span>📎</span>
          <span className="file-name">{file.name}</span>
          <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </span>
          <button
            className="remove-btn"
            onClick={() => { setFile(null); setStep("idle"); setTranscript(""); setError(""); }}
            aria-label="Remove file"
          >✕</button>
        </div>
      )}

      {/* Progress steps */}
      {step !== "idle" && (
        <div className="progress-steps">
          <div className={`step ${step === "transcribing" ? "active" : "done"}`}>
            <span className="step-dot" />
            <span>Transcribing</span>
          </div>
          <div className="step-sep" />
          <div className={`step ${step === "ready" ? "" : step === "summarising" ? "active" : step === "done" ? "done" : ""}`}>
            <span className="step-dot" />
            <span>Summarising</span>
          </div>
        </div>
      )}

      {/* Transcript preview */}
      {transcript && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: 6 }}>
            Transcript preview:
          </div>
          <div style={{
            background: "var(--bg-secondary)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            padding: "12px 14px",
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
            maxHeight: 120,
            overflowY: "auto",
            lineHeight: 1.6,
          }}>
            {transcript.slice(0, 500)}{transcript.length > 500 ? "…" : ""}
          </div>
        </div>
      )}

      <ErrorBanner msg={error} />

      <div className="btn-row">
        {step === "idle" || step === "ready" ? (
          <>
            <button
              className="btn btn-primary"
              onClick={step === "ready" ? handleSummarise : handleTranscribe}
              disabled={!file || isBusy}
            >
              {step === "ready" ? "✨ Summarise" : "🎙️ Transcribe Audio"}
            </button>
            {step === "ready" && (
              <button
                className="btn btn-secondary"
                onClick={handleTranscribe}
                disabled={isBusy}
              >
                ↩ Re-transcribe
              </button>
            )}
          </>
        ) : (
          <button className="btn btn-primary" disabled>
            <Spinner />
            {step === "transcribing" ? "Transcribing…" : "Summarising…"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── PasteTranscriptTab ── */
function PasteTranscriptTab({ onSummary }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSummarise = async () => {
    if (!text.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/upload-transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      onSummary(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">📝 Paste Transcript</div>
      <textarea
        className="transcript-textarea"
        placeholder="Paste your meeting transcript here…&#10;&#10;Example:&#10;Alice: Let's kick off the sprint planning…&#10;Bob: I can take the API ticket…"
        value={text}
        onChange={(e) => { setText(e.target.value); setError(""); }}
        spellCheck={false}
      />
      <div className="char-count">{text.length.toLocaleString()} characters</div>

      <ErrorBanner msg={error} />

      <div className="btn-row">
        <button
          className="btn btn-primary"
          onClick={handleSummarise}
          disabled={loading || !text.trim()}
        >
          {loading ? <><Spinner /> Summarising…</> : "✨ Summarise"}
        </button>
        {text && (
          <button
            className="btn btn-secondary"
            onClick={() => { setText(""); setError(""); }}
            disabled={loading}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

/* ── App (root) ── */
export default function App() {
  const [activeTab, setActiveTab] = useState("audio");
  const [summary, setSummary] = useState(null);

  const handleSummary = (data) => setSummary(data);
  const handleReset   = () => setSummary(null);

  return (
    <div className="app">
      <header className="header">
        <span className="header-icon">🎙️</span>
        <h1>AI Meeting Summariser</h1>
        <p>Whisper speech-to-text · Claude AI analysis · Instant structured insights</p>
      </header>

      {!summary ? (
        <>
          <div className="tabs" role="tablist">
            <button
              className={`tab-btn${activeTab === "audio" ? " active" : ""}`}
              role="tab"
              aria-selected={activeTab === "audio"}
              onClick={() => setActiveTab("audio")}
            >
              🎙️ Audio Upload
            </button>
            <button
              className={`tab-btn${activeTab === "paste" ? " active" : ""}`}
              role="tab"
              aria-selected={activeTab === "paste"}
              onClick={() => setActiveTab("paste")}
            >
              📝 Paste Transcript
            </button>
          </div>

          {activeTab === "audio"
            ? <AudioUploadTab onSummary={handleSummary} />
            : <PasteTranscriptTab onSummary={handleSummary} />
          }
        </>
      ) : (
        <Results data={summary} onReset={handleReset} />
      )}
    </div>
  );
}
