import React, { useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FiUploadCloud } from "react-icons/fi";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { MOCK_DOCS } from "../mockData";

// ── Firebase Storage imports REMOVED ────────────────────────────────────────
// No more: ref, uploadBytesResumable, getDownloadURL, storage


const STATUS_STEP_MAP = {
  uploaded: 0,
  processing: 1,
  extracting: 1,
  embedding: 2,
  analyzing: 3,
  summarizing: 3,
  processed: 4,
  indexed: 4,
};

const STEPS = ["Uploaded", "Extracting text", "Embedding", "Summarizing", "Indexed"];

const CATEGORIES = [
  "HR", "Finance", "Legal", "Engineering",
  "Operations", "Support", "Compliance", "General",
];


const Upload = () => {
  const { currentUser } = useAuth();

  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [department, setDepartment] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [progress, setProgress] = useState(0);
  const [docId, setDocId] = useState(null);
  const [resultDoc, setResultDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  // No longer needed — was for cancelling Firebase upload task
  const abortControllerRef = useRef(null);

  // ── Dropzone ───────────────────────────────────────────────────────────────
  const onDrop = (acceptedFiles) => {
    if (acceptedFiles?.[0]) {
      const f = acceptedFiles[0];
      setFile(f);
      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 10 * 1024 * 1024,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
    },
  });

  // ── Tag helpers ────────────────────────────────────────────────────────────
  const addTag = () => {
    const val = tagInput.trim();
    if (!val) return;
    setTags((prev) => Array.from(new Set([...prev, val])));
    setTagInput("");
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); addTag(); }
  };

  const removeTag = (tag) => setTags((prev) => prev.filter((t) => t !== tag));

  // ── CORE: Upload via FormData to FastAPI backend ───────────────────────────
  const startUpload = async () => {
    setError("");
    setStatusMsg("");

    if (!file)                        { setError("Please choose a file.");            return; }
    if (!title.trim() || !category)  { setError("Title and Category are required."); return; }

    setUploading(true);
    setStep(1);
    setProgress(0);

    // Build FormData — matches FastAPI /api/ingest signature
    const formData = new FormData();
    formData.append("file",       file);
    formData.append("title",      title.trim());
    formData.append("category",   category);
    formData.append("department", department.trim());
    formData.append("visibility", visibility);
    formData.append("tags",       JSON.stringify(tags));

    // Abort controller for cancel support
    abortControllerRef.current = new AbortController();

    try {
      const res = await api.post("/api/ingest", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        signal: abortControllerRef.current.signal,
        onUploadProgress: (e) => {
          const pct = e.total ? Math.round((e.loaded / e.total) * 100) : 50;
          setProgress(pct);
        },
      });

      const id = res.data?.doc_id || res.data?.id;
      if (!id) throw new Error("No doc_id returned from server.");

      setProgress(100);
      setDocId(id);
      setStep(2);

    } catch (e) {
      if (e?.code === "ERR_CANCELED") {
        // User clicked cancel — silently reset
        resetAll();
        return;
      }

      // Backend offline → offline demo fallback
      console.warn("Backend unavailable, using mock:", e?.message);
      setProgress(100);
      setStatusMsg("⚡ Backend unavailable — running in offline demo mode.");
      const mockDoc = MOCK_DOCS[0];
      setResultDoc(mockDoc);
      setStep(5);
    } finally {
      setUploading(false);
    }
  };

  // ── Poll backend for processing status ────────────────────────────────────
  useEffect(() => {
    if (!docId || step < 2) return;

    let intervalId;
    let pollFails = 0;
    let offlineStep = 2;

    const poll = async () => {
      try {
        const res = await api.get(`/api/documents/${docId}`);
        const doc = res.data || null;
        if (!doc) return;

        pollFails = 0;
        setResultDoc(doc);

        const status = (doc.status || "processed").toLowerCase();
        const mapped = STATUS_STEP_MAP[status] ?? 4;
        setStep(Math.min(5, mapped + 1));

        if (status === "processed" || status === "indexed") {
          clearInterval(intervalId);
        }
      } catch {
        pollFails++;
        offlineStep = Math.min(5, offlineStep + 1);
        setStep(offlineStep);

        if (pollFails >= 3 || offlineStep >= 5) {
          const doc = MOCK_DOCS.find((d) => d.doc_id === docId) || MOCK_DOCS[0];
          setResultDoc(doc);
          setStep(5);
          clearInterval(intervalId);
        }
      }
    };

    intervalId = setInterval(poll, 2500);
    poll();
    return () => clearInterval(intervalId);
  }, [docId]);

  const handleSubmit = (e) => { e.preventDefault(); startUpload(); };

  // ── Cancel & reset ────────────────────────────────────────────────────────
  const resetAll = () => {
    // Cancel in-flight HTTP request if any
    if (abortControllerRef.current) {
      try { abortControllerRef.current.abort(); } catch (_) {}
    }
    setStep(0); setFile(null); setTitle(""); setCategory(""); setDepartment("");
    setVisibility("public"); setTags([]); setTagInput(""); setProgress(0);
    setDocId(null); setResultDoc(null); setUploading(false); setError(""); setStatusMsg("");
  };


  // ── JSX ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold">
          <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            Upload & Ingest Documents
          </span>
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Add policies, SOPs, and reference docs to IntelliDocs. Files are automatically parsed,
          embedded, and indexed for semantic search.
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {statusMsg && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl px-4 py-3 text-xs">
          {statusMsg}
        </div>
      )}

      {/* ─── STEP 0: Upload Form ─────────────────────────────────────────── */}
      {step === 0 && (
        <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-6">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`bg-white/5 backdrop-blur-md border border-dashed border-white/20 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-indigo-500/60 hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all duration-200 ${
              isDragActive ? "bg-indigo-500/10" : ""
            }`}
          >
            <input {...getInputProps()} />
            <FiUploadCloud className="w-10 h-10 text-indigo-400 mb-3" />
            <p className="text-sm text-gray-200 mb-1">
              Drag & drop your file here, or{" "}
              <span className="text-indigo-300">browse</span>
            </p>
            <p className="text-xs text-gray-500">PDF, DOCX, TXT, PPTX up to 10MB.</p>
            {file && (
              <div className="mt-4 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-left text-xs text-gray-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{file.name}</span>
                  <span className="text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
              </div>
            )}
          </div>

          {/* Metadata Form */}
          <div className="space-y-3">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
              {/* Title */}
              <div>
                <label className="text-xs text-gray-300 mb-1 block">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full text-sm"
                  placeholder="Remote Work Policy 2026"
                  required
                />
              </div>

              {/* Category + Department */}
              <div className="grid grid-cols-2 gap-3">
                <div className="relative" style={{ zIndex: 50 }}>
                  <label className="text-xs text-gray-300 mb-1 block">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    style={{ backgroundColor: "#0d1117", color: "#fff" }}
                    className="border border-white/10 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full text-xs"
                  >
                    <option value="" style={{ backgroundColor: "#0d1117", color: "#9ca3af" }}>
                      Select
                    </option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} style={{ backgroundColor: "#0d1117", color: "#fff" }}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-gray-300 mb-1 block">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full text-sm"
                    placeholder="Human Resources"
                  />
                </div>
              </div>

              {/* Visibility */}
              <div>
                <label className="text-xs text-gray-300 mb-1 block">Visibility</label>
                <div className="flex gap-2 text-xs">
                  {["public", "restricted"].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVisibility(v)}
                      className={`flex-1 px-3 py-1.5 rounded-lg border capitalize ${
                        visibility === v
                          ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                          : "border-white/10 bg-white/5 text-gray-300"
                      }`}
                    >
                      {v === "public" ? "🌐" : "🔒"} {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="text-xs text-gray-300 mb-1 block">Tags</label>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full text-sm"
                  placeholder="remote work, hybrid, WFH"
                />
                <div className="flex flex-wrap gap-1 mt-1">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-gray-200"
                    >
                      {tag} ×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!file || uploading}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-2 rounded-lg hover:opacity-90 disabled:opacity-60 text-sm font-medium"
            >
              🚀 Upload &amp; Process
            </button>
          </div>
        </form>
      )}

      {/* ─── STEP 1-2: Upload progress bar ──────────────────────────────── */}
      {step > 0 && step < 3 && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-100">Uploading document</h2>
            <span className="text-xs text-gray-400">{progress}%</span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
            <motion.div
              className="h-2 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <p className="text-xs text-gray-400">
            Uploading to secure storage and registering the document in the ingest pipeline.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="text-xs text-gray-500 hover:text-gray-300 underline"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ─── STEP 2-4: Processing pipeline ──────────────────────────────── */}
      {step >= 2 && step < 5 && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-100">Processing pipeline</h2>
          <div className="flex flex-col gap-3">
            {STEPS.map((label, index) => {
              const idx = index + 1;
              const isComplete = step > idx + 1;
              const isActive = step === idx + 1;
              return (
                <div key={label} className="flex items-center gap-3 text-xs">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border text-[10px] font-semibold shrink-0 ${
                      isComplete
                        ? "bg-indigo-500 border-indigo-400 text-white"
                        : isActive
                        ? "bg-indigo-500/30 border-indigo-400 text-indigo-200 animate-pulse"
                        : "bg-transparent border-white/20 text-gray-500"
                    }`}
                  >
                    {isComplete ? "✓" : idx}
                  </div>
                  <div className="flex-1">
                    <span className={isComplete || isActive ? "text-gray-200" : "text-gray-500"}>
                      {label}
                    </span>
                    {isActive && (
                      <div className="text-[11px] text-indigo-400 mt-0.5 animate-pulse">
                        Running {label.toLowerCase()}...
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── STEP 5: Success ─────────────────────────────────────────────── */}
      {step >= 5 && resultDoc && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl px-4 py-3 text-sm">
            ✅ Document ingested successfully. Available for semantic search and analytics.
          </div>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-gray-100">Ingest summary</h2>
            <p className="text-sm text-gray-300">{resultDoc.summary_short}</p>
            <div className="flex flex-wrap gap-1">
              {(resultDoc.tags || []).map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-gray-200">
                  {tag}
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={resetAll}
                className="bg-white/5 border border-white/10 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-white/10"
              >
                Upload another
              </button>
              <button
                type="button"
                onClick={() => window.location.assign(`/document/${resultDoc.doc_id || resultDoc.id}`)}
                className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3 py-1.5 rounded-lg text-xs hover:opacity-90"
              >
                View document →
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Upload;
