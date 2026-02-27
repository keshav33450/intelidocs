import React from "react";
import { useNavigate } from "react-router-dom";
import { FiFileText, FiFile, FiHeart } from "react-icons/fi";
import { formatDistanceToNow } from "date-fns";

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

const matchTypeClasses = {
  semantic: "bg-indigo-500/10 text-indigo-300",
  keyword: "bg-amber-500/10 text-amber-300",
  hybrid: "bg-violet-500/10 text-violet-300"
};

const CategoryBadge = ({ category }) => {
  const cls = categoryClasses[category] || categoryClasses.General;
  return (
    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${cls}`}>
      {category}
    </span>
  );
};

const DocumentCard = ({ doc, variant = "full", isBookmarked = false, onBookmark }) => {
  const navigate = useNavigate();
  const created =
    doc && doc.created_at
      ? formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })
      : "";
  const safeDoc = {
    category: "General",
    department: "",
    tags: [],
    version_number: 1,
    relevance_score: 0,
    file_type: "pdf",
    ...doc
  };

  const handleClick = () => {
    if (variant === "full") {
      navigate(`/document/${doc.doc_id}`);
    }
  };

  const bookmarkButton = (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onBookmark && onBookmark(doc);
      }}
      className={`rounded-full p-1.5 border border-white/10 hover:border-pink-400/60 transition-colors ${
        isBookmarked ? "bg-pink-500/20 text-pink-300" : "text-gray-400"
      }`}
    >
      <FiHeart className={`w-4 h-4 ${isBookmarked ? "fill-pink-400" : ""}`} />
    </button>
  );

  if (variant === "compact") {
    return (
      <div
        onClick={handleClick}
        className="cursor-pointer glass-card-tight glass-hover p-4 flex flex-col gap-1"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold line-clamp-1 flex items-center gap-1.5">
              <FiFileText className="w-4 h-4 text-indigo-400" />
              {safeDoc.title}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-gray-400">
          <CategoryBadge category={safeDoc.category} />
              <span className="text-gray-500">{created}</span>
            </div>
          </div>
          {bookmarkButton}
        </div>
        <p className="text-xs text-gray-400 line-clamp-1 mt-1">{doc.summary_short}</p>
      </div>
    );
  }

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer glass-card glass-hover p-5 flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-sm md:text-base line-clamp-1 flex items-center gap-2">
          {safeDoc.file_type === "pdf" ? (
            <FiFileText className="w-4 h-4 text-indigo-400" />
          ) : (
            <FiFile className="w-4 h-4 text-indigo-400" />
          )}
          {safeDoc.title}
        </h3>
        {bookmarkButton}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
        <CategoryBadge category={safeDoc.category} />
        {safeDoc.department && <span>{safeDoc.department}</span>}
        {created && <span className="text-gray-500">{created}</span>}
        <span className="ml-auto text-[11px] text-gray-500">
          v{safeDoc.version_number} • {safeDoc.file_type?.toUpperCase()}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-1">
        {Array.isArray(safeDoc.tags) &&
          safeDoc.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-gray-200"
            >
              {tag}
            </span>
          ))}
        {Array.isArray(safeDoc.tags) && safeDoc.tags.length > 4 && (
          <span className="px-2 py-0.5 rounded-full bg-white/5 text-[11px] text-gray-400">
            +{safeDoc.tags.length - 4} more
          </span>
        )}
      </div>

      <p className="text-sm text-gray-400 line-clamp-2 mt-1">{safeDoc.summary_short}</p>

      {doc.matching_chunk && (
        <div className="mt-1 text-xs bg-yellow-400/10 text-yellow-200 px-3 py-2 rounded-lg line-clamp-1">
          {doc.matching_chunk}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
        <span className="px-2 py-0.5 rounded-full bg-white/5 text-gray-300">
          Score {(doc.relevance_score * 100).toFixed(0)}%
        </span>
        {doc.match_type && (
          <span
            className={`px-2 py-0.5 rounded-full font-medium ${
              matchTypeClasses[doc.match_type] || "bg-gray-500/10 text-gray-300"
            }`}
          >
            {doc.match_type.charAt(0).toUpperCase() + doc.match_type.slice(1)} match
          </span>
        )}
      </div>
    </div>
  );
};

export default DocumentCard;
