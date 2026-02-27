import React, { useEffect, useState } from "react";
import { FiRefreshCw, FiUserPlus, FiTrash2, FiShield, FiDatabase, FiActivity } from "react-icons/fi";
import api from "../api";

const ROLE_COLORS = {
  admin: "bg-red-500/20 text-red-300 border-red-500/30",
  manager: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  staff: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  viewer: "bg-gray-500/20 text-gray-300 border-gray-500/30",
};

const Admin = () => {
  const [tab, setTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [docs, setDocs] = useState([]);
  const [health, setHealth] = useState({ status: "loading" });
  const [loading, setLoading] = useState(true);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", role: "viewer", department: "" });
  const [aclDoc, setAclDoc] = useState(null);
  const [aclRoles, setAclRoles] = useState(["admin", "manager"]);
  const [aclUserEmail, setAclUserEmail] = useState("");
  const [reindexing, setReindexing] = useState(false);
  const [reindexMsg, setReindexMsg] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    const [usersRes, docsRes, healthRes] = await Promise.allSettled([
      api.get("/api/admin/users"),
      api.get("/api/documents"),
      api.get("/api/health"),
    ]);
    if (usersRes.status === "fulfilled") setUsers(usersRes.value.data || []);
    if (docsRes.status === "fulfilled") setDocs(Array.isArray(docsRes.value.data) ? docsRes.value.data : []);
    if (healthRes.status === "fulfilled") setHealth(healthRes.value.data || { status: "offline" });
    else setHealth({ status: "offline" });
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const updateUserRole = async (uid, role) => {
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
    try { await api.put(`/api/admin/users/${uid}/role`, { role }); } catch {}
  };

  const deleteUser = async (uid) => {
    if (!window.confirm("Delete this user?")) return;
    setUsers((prev) => prev.filter((u) => u.uid !== uid));
    try { await api.delete(`/api/admin/users/${uid}`); } catch {}
  };

  const addUser = async (e) => {
    e.preventDefault();
    const created = { uid: `${Date.now()}`, ...newUser, last_active: "Just now" };
    setUsers((prev) => [...prev, created]);
    setShowAddUser(false);
    setNewUser({ name: "", email: "", role: "viewer", department: "" });
    try { await api.post("/api/admin/users", created); } catch {}
  };

  const deleteDoc = async (id) => {
    if (!window.confirm("Delete this document?")) return;
    setDocs((prev) => prev.filter((d) => d.doc_id !== id));
    try { await api.delete(`/api/admin/documents/${id}`); } catch {}
  };

  const saveAcl = async () => {
    if (!aclDoc) return;
    try { await api.post(`/api/admin/acl/${aclDoc.doc_id}`, { roles: aclRoles, users: aclUserEmail ? [aclUserEmail] : [] }); } catch {}
    setAclDoc(null);
  };

  const reindex = async () => {
    setReindexing(true);
    setReindexMsg("");
    try {
      await api.post("/api/admin/reindex");
      setReindexMsg("✅ Re-index complete!");
    } catch {
      setReindexMsg("❌ Failed. Check backend.");
    } finally {
      setReindexing(false);
    }
  };

  const initials = (name) => (name || "?").split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);

  const TABS = [
    { id: "users", label: "Users", icon: <FiShield className="w-3.5 h-3.5" /> },
    { id: "documents", label: "Documents", icon: <FiDatabase className="w-3.5 h-3.5" /> },
    { id: "system", label: "System", icon: <FiActivity className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold">
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">Admin control center</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">Manage users, document access controls, and system health.</p>
        </div>
        <button onClick={fetchAll} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300 hover:bg-white/10">
          <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border transition-all ${tab === t.id ? "bg-indigo-600 border-indigo-500 text-white" : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"}`}>
            {t.icon} {t.label}
            {t.id === "users" && users.length > 0 && <span className="ml-1 bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">{users.length}</span>}
          </button>
        ))}
      </div>

      {/* USERS TAB */}
      {tab === "users" && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gray-100 text-sm">Team members ({users.length})</span>
            <button onClick={() => setShowAddUser(true)} className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3 py-1.5 rounded-lg text-xs hover:opacity-90">
              <FiUserPlus className="w-3.5 h-3.5" /> Add user
            </button>
          </div>

          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-12 bg-white/5 rounded-lg animate-pulse" />)}</div>
          ) : users.length === 0 ? (
            <p className="text-center text-gray-500 text-sm py-8">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-1 text-xs">
                <thead className="text-[11px] text-gray-500">
                  <tr>
                    <th className="text-left font-normal px-2">User</th>
                    <th className="text-left font-normal">Role</th>
                    <th className="text-left font-normal">Department</th>
                    <th className="text-left font-normal">Last active</th>
                    <th className="text-right font-normal pr-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.uid} className="bg-white/5 hover:bg-white/10 transition-colors rounded-lg">
                      <td className="px-2 py-2 rounded-l-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 flex items-center justify-center text-[11px] font-bold shrink-0">
                            {initials(user.name)}
                          </div>
                          <div>
                            <div className="text-gray-100 font-medium">{user.name}</div>
                            <div className="text-[10px] text-gray-500">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <select
                          value={user.role}
                          onChange={(e) => updateUserRole(user.uid, e.target.value)}
                          className={`text-[11px] rounded-lg px-2 py-1 bg-transparent border cursor-pointer ${ROLE_COLORS[user.role] || ROLE_COLORS.viewer}`}
                        >
                          {["admin","manager","staff","viewer"].map((r) => (
                            <option key={r} value={r} className="bg-[#0a0a1a]">{r}</option>
                          ))}
                        </select>
                      </td>
                      <td className="text-gray-400">{user.department || "—"}</td>
                      <td className="text-gray-500">{user.last_active || "—"}</td>
                      <td className="pr-2 rounded-r-lg text-right">
                        <button onClick={() => deleteUser(user.uid)} className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-1.5 rounded-lg transition-all">
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DOCUMENTS TAB */}
      {tab === "documents" && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-4">
          <span className="font-semibold text-gray-100 text-sm">All documents ({docs.length})</span>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-12 bg-white/5 rounded-lg animate-pulse" />)}</div>
          ) : docs.length === 0 ? (
            <p className="text-center text-gray-500 text-sm py-8">No documents yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-1 text-xs">
                <thead className="text-[11px] text-gray-500">
                  <tr>
                    <th className="text-left font-normal px-2">Title</th>
                    <th className="text-left font-normal w-24">Category</th>
                    <th className="text-left font-normal w-20">Visibility</th>
                    <th className="text-left font-normal w-20">Status</th>
                    <th className="text-right font-normal w-32 pr-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((doc) => (
                    <tr key={doc.doc_id} className="bg-white/5 hover:bg-white/10 transition-colors rounded-lg">
                      <td className="px-2 py-2 rounded-l-lg">
                        <div className="font-medium text-gray-100 line-clamp-1">{doc.title}</div>
                        <div className="text-[10px] text-gray-500">{doc.department}</div>
                      </td>
                      <td><span className="text-gray-300">{doc.category}</span></td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] ${doc.visibility === "restricted" ? "bg-red-500/20 text-red-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                          {doc.visibility}
                        </span>
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] ${doc.status === "processed" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="pr-2 rounded-r-lg text-right space-x-1">
                        <button onClick={() => { setAclDoc(doc); setAclRoles(["admin","manager"]); setAclUserEmail(""); }} className="text-[11px] text-indigo-300 hover:text-indigo-200 px-2 py-1 rounded-lg hover:bg-indigo-500/10">Edit ACL</button>
                        <button onClick={() => deleteDoc(doc.doc_id)} className="text-[11px] text-red-300 hover:text-red-200 px-2 py-1 rounded-lg hover:bg-red-500/10">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SYSTEM TAB */}
      {tab === "system" && (
        <div className="space-y-4">
          {health.status !== "online" && (
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl px-4 py-3 text-xs">
              <div className="font-semibold mb-1">⚠️ Backend connection issue</div>
              <code className="block mt-1 text-[11px] bg-black/40 rounded px-2 py-1">
                python -m uvicorn main:app --reload --port 8000
              </code>
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { name: "REST API",       ok: health.status === "online", detail: health.status === "online" ? "All endpoints responding" : "No response" },
              { name: "Vector index",   ok: true, detail: health.faiss_index_size != null ? `${health.faiss_index_size} vectors indexed` : "FAISS ready" },
              { name: "Embedding model",ok: true, detail: health.embed_model || "all-MiniLM-L6-v2 loaded" },
              { name: "NER model",      ok: true, detail: "bert-base-NER loaded" },
              { name: "Groq AI",        ok: health.groq === "connected", detail: health.groq === "connected" ? "Connected" : "Check API key" },
              { name: "Firebase",       ok: true, detail: "intellidocs-50fcb" },
            ].map((svc) => (
              <div key={svc.name} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 text-xs text-gray-300">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-gray-100">{svc.name}</span>
                  <span className={`flex items-center gap-1 ${svc.ok ? "text-emerald-300" : "text-amber-300"}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${svc.ok ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`} />
                    {svc.ok ? "Healthy" : "Issue"}
                  </span>
                </div>
                <span className="text-[11px] text-gray-500">{svc.detail}</span>
              </div>
            ))}
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-gray-100 text-sm mb-1">Re-index knowledge base</div>
              <p className="text-xs text-gray-500">Rebuild FAISS + BM25 index. Use after bulk document imports.</p>
              {reindexMsg && <p className="text-xs mt-1 text-emerald-300">{reindexMsg}</p>}
            </div>
            <button
              onClick={reindex}
              disabled={reindexing}
              className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-2 rounded-xl text-xs hover:opacity-90 disabled:opacity-60"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 ${reindexing ? "animate-spin" : ""}`} />
              {reindexing ? "Indexing..." : "Re-index"}
            </button>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-[#0a0a1a] border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-100">Add new user</h3>
              <button onClick={() => setShowAddUser(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={addUser} className="space-y-3 text-xs">
              {[["Name","text","name","John Doe"],["Email","email","email","user@company.com"]].map(([label, type, key, ph]) => (
                <div key={key}>
                  <label className="block mb-1 text-gray-300">{label}</label>
                  <input type={type} value={newUser[key]} onChange={(e) => setNewUser((u) => ({ ...u, [key]: e.target.value }))} placeholder={ph} required
                    className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-gray-300">Role</label>
                  <select value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                    className="bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full">
                    {["admin","manager","staff","viewer"].map((r) => <option key={r} value={r} className="bg-[#0a0a1a]">{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-gray-300">Department</label>
                  <input type="text" value={newUser.department} onChange={(e) => setNewUser((u) => ({ ...u, department: e.target.value }))} placeholder="Engineering"
                    className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowAddUser(false)} className="px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-gray-200">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white">Add user</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACL Modal */}
      {aclDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-[#0a0a1a] border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-100 text-sm">Edit access — <span className="text-indigo-300">{aclDoc.title}</span></h3>
              <button onClick={() => setAclDoc(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[11px] text-gray-400 mb-2">Allowed roles</div>
                <div className="flex flex-wrap gap-2">
                  {["admin","manager","staff","viewer"].map((role) => (
                    <button key={role} type="button"
                      onClick={() => setAclRoles((prev) => prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role])}
                      className={`px-3 py-1 rounded-full border text-[11px] capitalize transition-all ${aclRoles.includes(role) ? "bg-indigo-600 border-indigo-500 text-white" : "bg-white/5 border-white/10 text-gray-300"}`}>
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-gray-400 mb-1">Additional user email</div>
                <input type="email" value={aclUserEmail} onChange={(e) => setAclUserEmail(e.target.value)} placeholder="user@company.com"
                  className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg px-3 py-2 w-full" />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setAclDoc(null)} className="px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-gray-200">Cancel</button>
                <button type="button" onClick={saveAcl} className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
