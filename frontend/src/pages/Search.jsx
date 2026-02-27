import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiSearch, FiX, FiFilter, FiClock, FiZap } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import DocumentCard from "../components/DocumentCard";

const ALL_CATEGORIES = ["HR","Finance","Legal","Engineering","Operations","Compliance","Support","General"];

const Search = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("hybrid");
  const [filters, setFilters] = useState({ categories: [], fileTypes: [], tags: [], dateFrom: "", dateTo: "" });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [latency, setLatency] = useState(null);
  const [bookmarkIds, setBookmarkIds] = useState(new Set());
  const [tagInput, setTagInput] = useState("");
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("q") || "";
    const tag = params.get("tag") || "";
    if (q) setQuery(q);
    if (tag) setFilters((f) => ({ ...f, tags: [tag] }));
    if (q) handleSearch(q, { categories: [], fileTypes: [], tags: tag ? [tag] : [], dateFrom: "", dateTo: "" }, "hybrid", true);
  }, []);

  const handleSearch = useCallback(async (q, currentFilters, currentMode, fromInit) => {
    const trimmed = (q || query).trim();
    if (!trimmed) return;
    setLoading(true);
    setHasSearched(true);
    const start = performance.now();
    try {
      const res = await api.post("/api/search", {
        query: trimmed,
        mode: currentMode || mode,
        filters: currentFilters || filters,
      });
      const data = res.data || {};
      setResults(data.results || data.documents || []);
    } catch {
      setResults([]);
    } finally {
      setLatency(Math.max(10, Math.round(performance.now() - start)));
      setLoading(false);
    }
    if (!fromInit) navigate(`/search?q=${encodeURIComponent(trimmed)}`, { replace: true });
  }, [query, mode, filters, navigate]);

  const updateFilterArray = (key, val) => {
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val],
    }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      setFilters((f) => ({ ...f, tags: [...new Set([...f.tags, tagInput.trim()])] }));
      setTagInput("");
    }
  };

  const removeTag = (tag) => setFilters((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));

  const toggleBookmark = async (doc) => {
    const isBookmarked = bookmarkIds.has(doc.doc_id);
    const next = new Set(bookmarkIds);
    if (isBookmarked) next.delete(doc.doc_id);
    else next.add(doc.doc_id);
    setBookmarkIds(next);
    try {
      if (isBookmarked) await api.delete(`/api/bookmarks/${doc.doc_id}`);
      else await api.post("/api/bookmarks", { doc_id: doc.doc_id });
    } catch {}
  };

  const clearAll = () => {
    setFilters({ categories: [], fileTypes: [], tags: [], dateFrom: "", dateTo: "" });
    setQuery("");
    setResults([]);
    setHasSearched(false);
    setLatency(null);
    navigate("/search", { replace: true });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight">
            <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
              Intelligent document search
            </span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Combine filters, tags, and AI modes to find the exact policy or guide you need.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-gray-400">
          <span className="px-2 py-1 rounded-full bg-white/5 border border-white/10">
            Try: <span className="text-indigo-300">"remote work policy"</span>
          </span>
        </div>
      </div>

      {/* Search bar */}
      <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="flex gap-2">
        <div className="flex-1 bg-white/5 backdrop-blur-md border border-white/10 rounded-xl px-4 flex items-center gap-3 h-12 hover:border-indigo-500/50 transition-all">
          <FiSearch className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search policies, guides, SOPs..."
            className="bg-transparent outline-none text-sm text-white placeholder-gray-500 flex-1"
            autoFocus
          />
          {query && (
            <button type="button" onClick={clearAll} className="text-gray-500 hover:text-gray-300">
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
        {/* Mode selector */}
        <div className="flex bg-white/5 border border-white/10 rounded-xl overflow-hidden text-xs">
          {["hybrid","semantic","keyword"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-2 capitalize transition-all ${mode === m ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white hover:bg-white/5"}`}
            >
              {m === "hybrid" ? "⚡ Hybrid" : m === "semantic" ? "🧠 Semantic" : "🔤 Keyword"}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 rounded-xl text-sm font-medium hover:opacity-90 transition-all shrink-0"
        >
          Search
        </button>
      </form>

      <div className="flex gap-6">
        {/* Filters sidebar */}
        <aside className={`w-64 shrink-0 space-y-4 ${showFilters ? "" : "hidden lg:block"}`}>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-100 flex items-center gap-2"><FiFilter className="w-3.5 h-3.5" /> Filters</h2>
              <button type="button" onClick={clearAll} className="text-[11px] text-indigo-400 hover:text-indigo-300">Clear all</button>
            </div>

            {/* Category */}
            <div>
              <div className="text-[11px] uppercase tracking-wide text-gray-500 mb-2">Category</div>
              <div className="grid grid-cols-2 gap-1">
                {ALL_CATEGORIES.map((cat) => (
                  <label key={cat} className="flex items-center gap-1.5 cursor-pointer hover:text-white text-gray-300">
                    <input type="checkbox" className="accent-indigo-500" checked={filters.categories.includes(cat)} onChange={() => updateFilterArray("categories", cat)} />
                    <span>{cat}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* File type */}
            <div>
              <div className="text-[11px] uppercase tracking-wide text-gray-500 mb-2">File Type</div>
              <div className="grid grid-cols-2 gap-1">
                {["PDF","DOCX","TXT","PPTX"].map((type) => (
                  <label key={type} className="flex items-center gap-1.5 cursor-pointer hover:text-white text-gray-300">
                    <input type="checkbox" className="accent-indigo-500" checked={filters.fileTypes.includes(type)} onChange={() => updateFilterArray("fileTypes", type)} />
                    <span>{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Date range */}
            <div>
              <div className="text-[11px] uppercase tracking-wide text-gray-500 mb-2">Date Range</div>
              <div className="space-y-1.5">
                <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))} className="bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500 rounded-lg px-2 py-1.5 w-full text-[11px]" />
                <input type="date" value={filters.dateTo} onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))} className="bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500 rounded-lg px-2 py-1.5 w-full text-[11px]" />
              </div>
            </div>

            {/* Tags */}
            <div>
              <div className="text-[11px] uppercase tracking-wide text-gray-500 mb-2">Tags</div>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Press Enter to add"
                className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-2 py-1.5 w-full text-[11px]"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {filters.tags.map((tag) => (
                  <button key={tag} type="button" onClick={() => removeTag(tag)} className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] hover:bg-red-500/20 hover:text-red-300">
                    {tag} ×
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSearch()}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white py-2 rounded-lg text-xs font-medium hover:opacity-90"
            >
              Apply Filters
            </button>
          </div>
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {/* Stats bar */}
          {hasSearched && !loading && (
            <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
              <span className="flex items-center gap-1"><FiZap className="w-3 h-3 text-indigo-400" />{results.length} results</span>
              {latency && <span className="flex items-center gap-1"><FiClock className="w-3 h-3" />{latency}ms</span>}
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 capitalize">{mode}</span>
            </div>
          )}

          {/* Loading skeletons */}
          {loading && (
            <div className="space-y-3">
              {[1,2,3,4].map((i) => (
                <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />
              ))}
            </div>
          )}

          {/* Results list */}
          {!loading && hasSearched && results.length > 0 && (
            <AnimatePresence>
              <div className="space-y-3">
                {results.map((doc, index) => (
                  <motion.div key={doc.doc_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: index * 0.04 }}>
                    <DocumentCard
                      doc={doc}
                      variant="full"
                      isBookmarked={bookmarkIds.has(doc.doc_id)}
                      onBookmark={toggleBookmark}
                    />
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>
          )}

          {/* Empty state */}
          {!loading && hasSearched && results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-white mb-2">No results found</h3>
              <p className="text-sm text-gray-400 mb-6 max-w-sm">
                Try different keywords, switch to <strong>Semantic</strong> mode, or remove some filters.
              </p>
              <div className="flex gap-2">
                <button onClick={clearAll} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-gray-300 hover:bg-white/10">Clear search</button>
                <button onClick={() => { setMode("semantic"); handleSearch(); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm hover:opacity-90">Try Semantic</button>
              </div>
            </div>
          )}

          {/* Initial empty state */}
          {!hasSearched && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="text-5xl mb-4">🧠</div>
              <h3 className="text-lg font-semibold text-white mb-2">AI-powered search</h3>
              <p className="text-sm text-gray-400 max-w-sm">
                Search by meaning, not just keywords. Try <span className="text-indigo-300">"remote work"</span> or <span className="text-indigo-300">"GDPR compliance"</span>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Search;
