import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";

const ACCEPTED_TYPES = ".pdf,.docx,.txt";

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
    file: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v5h5" /><path d="M9 13h6M9 17h6" /></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" /></>,
    send: <><path d="m3 3 18 9-18 9 4-9z" /><path d="M7 12h14" /></>,
    spark: <><path d="m12 2 1.4 4.6L18 8l-4.6 1.4L12 14l-1.4-4.6L6 8l4.6-1.4z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function DocumentPanel({ documents, loading, onUpload, onDelete }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const acceptFile = (file) => {
    if (file) onUpload(file);
  };

  return (
    <aside className="documents-panel">
      <div className="brand">
        <div className="brand-mark"><Icon name="spark" /></div>
        <div><strong>DocIntel</strong><span>Enterprise RAG</span></div>
      </div>

      <div className="panel-heading">
        <div><span className="eyebrow">Knowledge base</span><h2>Documents</h2></div>
        <span className="count-badge">{documents.length}</span>
      </div>

      <button
        className={`dropzone ${dragging ? "is-dragging" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); acceptFile(event.dataTransfer.files[0]); }}
        disabled={loading}
      >
        <input ref={inputRef} type="file" accept={ACCEPTED_TYPES} hidden onChange={(event) => acceptFile(event.target.files[0])} />
        <span className="upload-icon"><Icon name="upload" /></span>
        <span>{loading ? "Indexing document…" : "Upload a document"}</span>
        <small>PDF, DOCX or TXT · max 10 MB</small>
      </button>

      <div className="document-list" aria-live="polite">
        {documents.length === 0 && !loading ? (
          <div className="list-empty">Your indexed documents will appear here.</div>
        ) : documents.map((document) => (
          <article className="document-card" key={document.id}>
            <span className={`file-type type-${document.filename.split(".").pop()?.toLowerCase()}`}>
              <Icon name="file" size={18} />
            </span>
            <div className="document-info">
              <strong title={document.filename}>{document.filename}</strong>
              <span>{formatBytes(document.sizeBytes)} · {document.chunkCount} chunks</span>
            </div>
            <button className="icon-button" aria-label={`Delete ${document.filename}`} onClick={() => onDelete(document)}><Icon name="trash" size={17} /></button>
          </article>
        ))}
      </div>

      <div className="privacy-note"><span><Icon name="check" size={15} /></span> Answers are grounded in your sources</div>
    </aside>
  );
}

function Welcome({ hasDocuments }) {
  const prompts = hasDocuments
    ? ["Summarize the key findings", "What risks are mentioned?", "List the important dates"]
    : ["Upload a policy handbook", "Index a research report", "Add product documentation"];
  return (
    <div className="welcome">
      <div className="welcome-symbol"><Icon name="search" size={34} /></div>
      <span className="eyebrow">Grounded document Q&A</span>
      <h1>{hasDocuments ? "What would you like to know?" : "Turn documents into answers"}</h1>
      <p>{hasDocuments ? "Ask across your indexed documents. Every response includes the exact passages used." : "Upload your first document to build a searchable knowledge base with page-level citations."}</p>
      <div className="prompt-grid">
        {prompts.map((prompt) => <span key={prompt}>{prompt}</span>)}
      </div>
    </div>
  );
}

export function Answer({ question, result }) {
  return (
    <div className="conversation">
      <div className="question-row"><div><span>You</span><p>{question}</p></div></div>
      <article className="answer-card">
        <header><span className="assistant-mark"><Icon name="spark" size={18} /></span><div><strong>Document Intelligence</strong><small>{result.processingTimeMs} ms · {result.citations.length} sources</small></div></header>
        <p className="answer-text">{result.answer}</p>
        {result.citations.length > 0 && (
          <div className="citations">
            <h3>Sources</h3>
            {result.citations.map((citation, index) => (
              <details key={citation.chunkId} className="citation" open={index === 0}>
                <summary>
                  <span className="source-number">{index + 1}</span>
                  <span><strong>{citation.filename}</strong><small>Page {citation.pageNumber}</small></span>
                  <span className="score">{Math.round(citation.retrievalScore * 100)}% match</span>
                </summary>
                <blockquote>{citation.excerpt}</blockquote>
              </details>
            ))}
          </div>
        )}
        {!result.enoughRelevantContext && <div className="context-warning">No retrieved passage directly supports an answer.</div>}
      </article>
    </div>
  );
}

export function App() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState(null);
  const [submittedQuestion, setSubmittedQuestion] = useState("");
  const [error, setError] = useState("");

  const loadDocuments = async () => {
    try { setDocuments(await api.listDocuments()); }
    catch (requestError) { setError(requestError.message); }
  };

  useEffect(() => { loadDocuments(); }, []);

  const upload = async (file) => {
    setUploading(true); setError("");
    try { await api.uploadDocument(file); await loadDocuments(); }
    catch (requestError) { setError(requestError.message); }
    finally { setUploading(false); }
  };

  const remove = async (document) => {
    if (!window.confirm(`Delete ${document.filename} from the index?`)) return;
    setError("");
    try { await api.deleteDocument(document.id); setDocuments((current) => current.filter((item) => item.id !== document.id)); }
    catch (requestError) { setError(requestError.message); }
  };

  const ask = async (event) => {
    event.preventDefault();
    const value = question.trim();
    if (value.length < 3 || asking) return;
    setAsking(true); setError(""); setResponse(null); setSubmittedQuestion(value);
    try { setResponse(await api.ask(value)); setQuestion(""); }
    catch (requestError) { setError(requestError.message); }
    finally { setAsking(false); }
  };

  return (
    <main className="app-shell">
      <DocumentPanel documents={documents} loading={uploading} onUpload={upload} onDelete={remove} />
      <section className="workspace">
        <header className="topbar">
          <div><span className="status-dot" /> System ready</div>
          <span>{documents.length} document{documents.length === 1 ? "" : "s"} indexed</span>
        </header>
        {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
        <div className="content-area">
          {response ? <Answer question={submittedQuestion} result={response} /> : <Welcome hasDocuments={documents.length > 0} />}
        </div>
        <form className="question-form" onSubmit={ask}>
          <div className="question-box">
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Ask a question about your documents…" rows="1" disabled={asking} />
            <button type="submit" disabled={question.trim().length < 3 || asking} aria-label="Ask question">{asking ? <span className="spinner" /> : <Icon name="send" size={18} />}</button>
          </div>
          <small>Answers use retrieved passages only. Verify important details in the cited source.</small>
        </form>
      </section>
    </main>
  );
}
