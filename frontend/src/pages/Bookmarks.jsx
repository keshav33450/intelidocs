import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FiRefreshCw } from "react-icons/fi";
import api from "../api";
import DocumentCard from "../components/DocumentCard";

const Bookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/bookmarks");
      const data = Array.isArray(res.data) ? res.data : [];
      const normalized = data.map((item) => item.document ? item.document : item);
      setBookmarks(normalized);
    } catch {
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookmarks(); }, []);

  const categories = ["All", ...Array.from(new Set(bookmarks.map((b) => b.category || "General").filter(Boolean)))];
  const filtered = bookmarks.filter((b) => filter === "All" || (b.category || "General") === filter);

  const removeBookmark = async (doc) => {
    setBookmarks((prev) => prev.filter((b) => b.doc_id !== doc.doc_id));
    try { await api.delete(`/api/bookmarks/${doc.doc_id}`); } catch {}
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold">
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">Bookmarked documents</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">Quickly access important policies and references you've saved.</p>
        </div>
        <button onClick={fetchBookmarks} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300 hover:bg-white/10">
          <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2 text-xs">
        {categories.map((cat) => (
          <button key={cat} type="button" onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-full border transition-all ${filter === cat ? "bg-indigo-600 border-indigo-500 text-white" : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"}`}>
            {cat} {cat === "All" && bookmarks.length > 0 && <span className="ml-1 opacity-60">({bookmarks.length})</span>}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid md:grid-cols-2 gap-4">
          {[1,2,3,4].map((i) => <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />)}
        </div>
      )}

      {/* Empty state */}
      {!loading && bookmarks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="text-5xl mb-4">🔖</div>
          <h3 className="text-lg font-semibold text-white mb-2">No bookmarks yet</h3>
          <p className="text-sm text-gray-400 mb-6 max-w-sm">Search for documents and click the bookmark icon to save them here for quick access.</p>
          <button onClick={() => navigate("/search")} className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-2.5 rounded-xl text-sm hover:opacity-90">
            Explore documents
          </button>
        </div>
      )}

      {/* Results */}
      {!loading && filtered.length > 0 && (
        <AnimatePresence>
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((doc, index) => (
              <motion.div key={doc.doc_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.25, delay: index * 0.06 }}>
                <DocumentCard doc={doc} variant="full" isBookmarked onBookmark={removeBookmark} />
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      )}

      {!loading && bookmarks.length > 0 && filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          No bookmarks in <strong>{filter}</strong> category.
        </div>
      )}
    </div>
  );
};

export default Bookmarks;
