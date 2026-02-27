import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FiLock, FiShare2, FiDownload, FiBookmark } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { MOCK_DOCS } from "../mockData";
import DocumentCard from "../components/DocumentCard";

const categoryClasses = {
  HR: "bg-blue-500/20 text-blue-300",
  Finance: "bg-emerald-500/20 text-emerald-300",
  Legal: "bg-amber-500/20 text-amber-300",
  Engineering: "bg-cyan-500/20 text-cyan-300",
  Operations: "bg-orange-500/20 text-orange-300",
  Compliance: "bg-red-500/20 text-red-300",
  Support: "bg-pink-500/20 text-pink-300",
  General: "bg-gray-500/20 text-gray-300"
};

const DocumentView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const [doc, setDoc] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoc = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/documents/${id}`);
        setDoc(res.data || MOCK_DOCS.find((d) => d.doc_id === id));
      } catch {
        setDoc(MOCK_DOCS.find((d) => d.doc_id === id));
      } finally {
        setLoading(false);
      }
    };

    const fetchRelated = async () => {
      try {
        const res = await api.get(`/api/related/${id}`);
        setRelated(res.data || MOCK_DOCS.filter((d) => d.doc_id !== id).slice(0, 3));
      } catch {
        setRelated(MOCK_DOCS.filter((d) => d.doc_id !== id).slice(0, 3));
      }
    };

    fetchDoc();
    fetchRelated();
  }, [id]);

  if (loading || !doc) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isRestrictedViewer = doc.visibility === "restricted" && userRole === "viewer";

  const categoryCls = categoryClasses[doc.category] || categoryClasses.General;

  const handleTagClick = (tag) => {
    navigate(`/search?tag=${encodeURIComponent(tag)}`);
  };

  return (
    <div className="relative">
      {isRestrictedViewer && (
        <div className="absolute inset-0 z-20 bg-[#0a0a1a]/95 flex flex-col items-center justify-center text-center px-4">
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-8 max-w-sm">
            <FiLock className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <h2 className="text-lg font-semibold mb-2">Access Restricted</h2>
            <p className="text-sm text-gray-400 mb-4">
              This document is restricted. Contact your administrator to request access or upgrade
              your permissions.
            </p>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-2 rounded-lg text-sm hover:opacity-90"
            >
              Go back
            </button>
          </div>
        </div>
      )}

      <div className={`grid lg:grid-cols-[18rem,1fr,18rem] gap-6 ${isRestrictedViewer ? "pointer-events-none blur-sm" : ""}`}>
        <aside className="space-y-4">
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-base font-semibold leading-snug">{doc.title}</h1>
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${categoryCls}`}>
                {doc.category}
              </span>
            </div>
            <div className="text-xs text-gray-400 space-y-1">
              <div className="flex justify-between">
                <span>Department</span>
                <span className="text-gray-200">{doc.department || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>File type</span>
                <span className="text-gray-200">{doc.file_type?.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span>Visibility</span>
                <span className="text-gray-200 capitalize">{doc.visibility}</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="text-emerald-300 capitalize">{doc.status}</span>
              </div>
              <div className="flex justify-between">
                <span>Version</span>
                <span className="text-gray-200">v{doc.version_number}</span>
              </div>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-2 text-xs text-gray-300">
            <div className="font-semibold text-gray-100 mb-1">Version history</div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span>v{doc.version_number}</span>
                <span className="text-emerald-300">Current</span>
              </div>
              {doc.version_number > 1 && (
                <div className="flex items-center justify-between text-gray-500">
                  <span>v{doc.version_number - 1}</span>
                  <span>Previous</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-2 text-xs text-gray-300">
            <div className="font-semibold text-gray-100 mb-1">Actions</div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2 text-xs">
                  <FiDownload className="w-4 h-4" />
                  Download
                </span>
              </button>
              <button
                type="button"
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2 text-xs">
                  <FiBookmark className="w-4 h-4" />
                  Bookmark
                </span>
              </button>
              <button
                type="button"
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10"
              >
                <span className="flex items-center gap-2 text-xs">
                  <FiShare2 className="w-4 h-4" />
                  Share link
                </span>
              </button>
            </div>
          </div>
        </aside>

        <section className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 md:p-5 min-h-[300px]">
          {doc.file_type === "pdf" && doc.url ? (
            <iframe
              title={doc.title}
              src={doc.url}
              className="w-full h-[480px] rounded-lg border border-white/10"
            />
          ) : (
            <div className="text-sm text-gray-300 space-y-2 max-h-[480px] overflow-y-auto">
              <p>
                {doc.summary_short ||
                  "Preview not available for this file type. Use the download action to view the original document."}
              </p>
              {doc.matching_chunk && (
                <p className="bg-yellow-400/10 text-yellow-200 px-3 py-2 rounded-lg text-xs">
                  {doc.matching_chunk}
                </p>
              )}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="bg-gradient-to-r from-indigo-600/30 to-violet-600/30 border border-indigo-500/50 rounded-xl p-4 text-xs text-indigo-50 space-y-2">
            <div className="text-[11px] uppercase tracking-wide text-indigo-200">AI summary</div>
            <p>{doc.summary_short}</p>
            <p className="text-[11px] text-indigo-200/80">
              This summary was generated to highlight the most important clauses and operational details
              relevant to your teams.
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 text-xs text-gray-300 space-y-2">
            <div className="font-semibold text-gray-100">Tags</div>
            <div className="flex flex-wrap gap-1">
              {(doc.tags || []).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagClick(tag)}
                  className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-gray-200 hover:bg-indigo-500/30 hover:text-white"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-100">Related documents</span>
            </div>
            <div className="space-y-2">
              {related.map((d) => (
                <DocumentCard key={d.doc_id} doc={d} variant="compact" />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default DocumentView;
