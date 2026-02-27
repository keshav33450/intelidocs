import React, { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { FiRefreshCw, FiTrendingUp, FiAlertCircle } from "react-icons/fi";
import api from "../api";
import { useNavigate } from "react-router-dom";

const TOOLTIP_STYLE = {
  backgroundColor: "#111128", border: "1px solid #1e1e3f",
  borderRadius: "0.5rem", color: "#e5e7eb", fontSize: "0.75rem"
};

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/analytics");
      setAnalytics(res.data);
    } catch {
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 60000);
    return () => clearInterval(interval);
  }, []);

  const kpis = [
    { label: "Total searches",      value: analytics?.total_searches ?? "—",    color: "from-indigo-500 to-violet-500", icon: "🔍" },
    { label: "Avg latency (ms)",     value: analytics?.avg_latency ?? "—",       color: "from-violet-500 to-fuchsia-500", icon: "⚡" },
    { label: "Zero result queries",  value: analytics?.zero_result_count ?? "—", color: "from-amber-500 to-orange-500",  icon: "⚠️" },
    { label: "Documents indexed",    value: analytics?.total_docs ?? "—",        color: "from-cyan-500 to-sky-500",       icon: "📄" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold">
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Search Analytics
            </span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Understand how teams are using IntelliDocs.
          </p>
        </div>
        <button onClick={fetchAnalytics} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300 hover:bg-white/10 transition-all">
          <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <div key={kpi.label} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all duration-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xl">{kpi.icon}</span>
              <div className={`w-6 h-6 rounded-full bg-gradient-to-r ${kpi.color} opacity-70`} />
            </div>
            <div className="text-xs text-gray-400">{kpi.label}</div>
            <div className={`text-2xl font-bold mt-1 text-white ${loading ? "animate-pulse text-gray-600" : ""}`}>{kpi.value}</div>
          </div>
        ))}
      </div>

      {loading && !analytics && (
        <div className="grid lg:grid-cols-2 gap-6">
          {[1,2,3,4].map((i) => <div key={i} className="h-72 bg-white/5 rounded-xl animate-pulse" />)}
        </div>
      )}

      {analytics && (
        <>
          {/* Charts row 1 */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-100 mb-4 flex items-center gap-2">
                <FiTrendingUp className="w-4 h-4 text-indigo-400" /> Daily searches
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.daily || []}>
                    <CartesianGrid stroke="#1e1e3f" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2}
                      dot={{ r: 3, stroke: "#a5b4fc", strokeWidth: 1, fill: "#111827" }}
                      activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-100 mb-4">Top queries</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(analytics.top_queries || []).slice(0, 8)}>
                    <CartesianGrid stroke="#1e1e3f" strokeDasharray="3 3" />
                    <XAxis dataKey="query" stroke="#6b7280" tick={{ fontSize: 9 }} interval={0} angle={-20} textAnchor="end" height={50} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts row 2 */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-100 mb-4">Search mode distribution</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.modes || []} dataKey="value" nameKey="name" outerRadius={80} innerRadius={40}>
                      {(analytics.modes || []).map((entry, index) => (
                        <Cell key={entry.name} fill={entry.color || ["#6366f1","#8b5cf6","#06b6d4"][index % 3]} stroke="#020617" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {(analytics.modes || []).map((m, i) => (
                  <span key={m.name} className="text-[11px] flex items-center gap-1 text-gray-300">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: m.color || ["#6366f1","#8b5cf6","#06b6d4"][i % 3] }} />
                    {m.name}: {m.value}%
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-100 flex items-center gap-2">
                  <FiAlertCircle className="w-4 h-4 text-amber-400" /> Zero result queries
                </h2>
                <button
                  onClick={() => navigate("/upload")}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-lg text-xs hover:opacity-90"
                >
                  + Create doc
                </button>
              </div>
              {(analytics.zero_queries || []).length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-8">🎉 No zero-result queries! Great coverage.</p>
              ) : (
                <div className="space-y-2">
                  {(analytics.zero_queries || []).map((item) => (
                    <div key={item.query} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2 border border-white/5">
                      <span className="text-xs text-gray-200">{item.query}</span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px]">{item.count} searches</span>
                        <button onClick={() => navigate(`/upload?title=${encodeURIComponent(item.query)}`)} className="text-[11px] text-indigo-400 hover:text-indigo-300">Create →</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {!loading && !analytics && (
        <div className="text-center py-20">
          <p className="text-4xl mb-3">📊</p>
          <p className="text-gray-400 text-sm">Analytics unavailable. Start searching to generate data!</p>
          <button onClick={() => navigate("/search")} className="mt-4 px-4 py-2 bg-indigo-600 text-white text-sm rounded-xl hover:opacity-90">
            Go to Search
          </button>
        </div>
      )}
    </div>
  );
};

export default Analytics;
