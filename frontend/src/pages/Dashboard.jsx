import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiRefreshCw } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import DocumentCard from "../components/DocumentCard";

const Dashboard = () => {
  const { userName, userRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);
  const [trending, setTrending] = useState([]);
  const [health, setHealth] = useState({ status: "loading" });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, docsRes, trendRes, healthRes] = await Promise.allSettled([
        api.get("/api/stats"),
        api.get("/api/documents", { params: { limit: 5 } }),
        api.get("/api/analytics/queries"),
        api.get("/api/health"),
      ]);

      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (docsRes.status === "fulfilled") {
        const docs = Array.isArray(docsRes.value.data) ? docsRes.value.data : [];
        setRecentDocs(docs);
      }
      if (trendRes.status === "fulfilled") {
        const raw = trendRes.value.data?.top_queries || trendRes.value.data?.top || [];
        const labels = raw.map((t) => (typeof t === "string" ? t : t?.query || "")).filter(Boolean);
        setTrending(labels.slice(0, 6));
      }
      if (healthRes.status === "fulfilled") setHealth(healthRes.value.data);
      else setHealth({ status: "offline" });
    } catch {
      setHealth({ status: "offline" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // ✅ Auto-refresh every 30 seconds (real-time polling)
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const roleBadgeClasses = {
    admin: "bg-red-500/20 text-red-300",
    manager: "bg-purple-500/20 text-purple-300",
    staff: "bg-blue-500/20 text-blue-300",
    viewer: "bg-gray-500/20 text-gray-300",
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/search?q=${encodeURIComponent(search.trim())}`);
  };

  const statCards = [
    { label: "Total Documents", value: stats?.total_docs ?? "—", icon: "📄", color: "from-indigo-500 to-violet-500" },
    { label: "Searches Today",  value: stats?.searches_today ?? "—", icon: "🔍", color: "from-violet-500 to-fuchsia-500" },
    { label: "Processing",      value: stats?.processing ?? "—", icon: "⚙️", color: "from-amber-500 to-orange-500" },
    { label: "AI Summaries",    value: stats?.summaries ?? "—", icon: "🤖", color: "from-cyan-500 to-sky-500" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-8">

      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">
            {greeting},{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              {userName || "there"}!
            </span>{" "}
            <span className="align-middle">👋</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Centralize policies, procedures, and knowledge so your teams can move faster.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className={`text-[11px] px-2 py-1 rounded-full uppercase tracking-wide font-medium ${roleBadgeClasses[userRole] || roleBadgeClasses.viewer}`}>
            {userRole}
          </span>
          <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${health.status === "online" ? "bg-emerald-500/10 text-emerald-300" : health.status === "loading" ? "bg-gray-500/10 text-gray-400" : "bg-amber-500/10 text-amber-300"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${health.status === "online" ? "bg-emerald-400" : health.status === "loading" ? "bg-gray-400 animate-pulse" : "bg-amber-400"}`} />
            <span>{health.status === "online" ? "System healthy" : health.status === "loading" ? "Connecting..." : "Offline"}</span>
          </div>
          <button onClick={fetchAll} title="Refresh" className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all">
            <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Quick Search */}
      <form onSubmit={handleQuickSearch}>
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2 flex items-center gap-3 h-12 hover:border-indigo-500/50 transition-all duration-200">
          <FiSearch className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your company knowledge base instantly..."
            className="bg-transparent border-none outline-none text-sm text-white placeholder-gray-500 flex-1"
          />
          <button type="submit" className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium hover:opacity-90 transition-all shrink-0">
            Search
          </button>
        </div>
      </form>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.07 }}
            className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 flex flex-col gap-1 hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.2)] transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{card.icon}</span>
              <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${card.color} opacity-60`} />
            </div>
            <div className="text-xs text-gray-400 mt-1">{card.label}</div>
            <div className={`text-2xl font-bold text-white mt-1 ${loading ? "animate-pulse text-gray-600" : ""}`}>
              {card.value}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Docs + Trending */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Documents */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Recent documents</h2>
              <button type="button" onClick={() => navigate("/search")} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                View all →
              </button>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : recentDocs.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm">
                <p className="text-2xl mb-2">📂</p>
                <p>No documents yet.</p>
                <button onClick={() => navigate("/upload")} className="mt-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-1.5 rounded-lg text-xs hover:opacity-90">
                  Upload your first document
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentDocs.map((doc) => (
                  <DocumentCard key={doc.doc_id || doc.id} doc={doc} variant="compact" />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Trending Topics */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-3">Trending topics</h2>
            {trending.length === 0 ? (
              <p className="text-xs text-gray-500">No trending topics yet. Start searching!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {trending.map((topic, index) => {
                  const label = typeof topic === "string" ? topic : topic?.query || "";
                  if (!label) return null;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => navigate(`/search?q=${encodeURIComponent(label)}`)}
                      className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-xs hover:bg-cyan-500/20 transition-all duration-200"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* System Health */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-3">System health</h2>
            <div className="space-y-2 text-xs">
              {[
                { label: "Search API",       ok: health.status === "online", value: health.status === "online" ? "Online" : "Offline" },
                { label: "Vector index",     ok: true, value: health.faiss_index_size != null ? `${health.faiss_index_size} vectors` : "Healthy" },
                { label: "Embedding model",  ok: true, value: health.embed_model || "Healthy" },
                { label: "Groq AI",          ok: health.groq === "connected", value: health.groq === "connected" ? "Connected" : "Offline" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-gray-400">{item.label}</span>
                  <span className={`flex items-center gap-1 ${item.ok ? "text-emerald-300" : "text-amber-300"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${item.ok ? "bg-emerald-400" : "bg-amber-400"}`} />
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
