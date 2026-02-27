import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FiLogOut, FiMenu, FiX } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

const navLinkClass = ({ isActive }) =>
  `text-sm transition-colors ${isActive ? "text-indigo-400 font-medium" : "text-gray-300 hover:text-white"}`;

const roleIsAtLeast = (role, minimum) => {
  const order = ["viewer", "staff", "manager", "admin"];
  return order.indexOf(role) >= order.indexOf(minimum);
};

const roleBadgeClasses = {
  admin: "bg-red-500/20 text-red-300",
  manager: "bg-purple-500/20 text-purple-300",
  staff: "bg-blue-500/20 text-blue-300",
  viewer: "bg-gray-500/20 text-gray-300"
};

const Navbar = () => {
  const { currentUser, userRole, userName, clearMock } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const initials =
    userName && typeof userName === "string"
      ? userName
          .split(" ")
          .map((p) => p[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "ID";

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Failed to sign out", error);
    }
    if (clearMock) {
      clearMock();
    }
    navigate("/login");
  };

  if (!currentUser) return null;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#0a0a1a]/80 backdrop-blur border-b border-white/10 h-16 flex items-center">
      <div className="max-w-6xl mx-auto w-full px-6 flex items-center justify-between gap-4">
        <Link to="/dashboard" className="flex items-center gap-2">
          <span className="font-semibold text-lg tracking-tight bg-gradient-to-r from-indigo-300 via-sky-300 to-violet-400 bg-clip-text text-transparent">
            IntelliDocs
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/search" className={navLinkClass}>
            Search
          </NavLink>
          {roleIsAtLeast(userRole, "staff") && (
            <NavLink to="/upload" className={navLinkClass}>
              Upload
            </NavLink>
          )}
          <NavLink to="/bookmarks" className={navLinkClass}>
            Bookmarks
          </NavLink>
          {roleIsAtLeast(userRole, "manager") && (
            <NavLink to="/analytics" className={navLinkClass}>
              Analytics
            </NavLink>
          )}
          {userRole === "admin" && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 flex items-center justify-center text-sm font-semibold">
              {initials}
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 leading-tight">{userName || currentUser.email}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide ${roleBadgeClasses[userRole]}`}
              >
                {userRole}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="hidden sm:inline-flex items-center gap-1 text-xs bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3 py-1.5 rounded-lg hover:opacity-90"
          >
            <FiLogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
          <button
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/10"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden absolute top-16 inset-x-0 bg-[#0a0a1a]/95 border-b border-white/10 px-6 pb-4">
          <div className="flex items-center gap-3 py-3 border-b border-white/10 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 flex items-center justify-center text-sm font-semibold">
              {initials}
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 leading-tight">{userName || currentUser.email}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide ${roleBadgeClasses[userRole]}`}
              >
                {userRole}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <NavLink to="/dashboard" className={navLinkClass} onClick={() => setOpen(false)}>
              Dashboard
            </NavLink>
            <NavLink to="/search" className={navLinkClass} onClick={() => setOpen(false)}>
              Search
            </NavLink>
            {roleIsAtLeast(userRole, "staff") && (
              <NavLink to="/upload" className={navLinkClass} onClick={() => setOpen(false)}>
                Upload
              </NavLink>
            )}
            <NavLink to="/bookmarks" className={navLinkClass} onClick={() => setOpen(false)}>
              Bookmarks
            </NavLink>
            {roleIsAtLeast(userRole, "manager") && (
              <NavLink to="/analytics" className={navLinkClass} onClick={() => setOpen(false)}>
                Analytics
              </NavLink>
            )}
            {userRole === "admin" && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setOpen(false)}>
                Admin Panel
              </NavLink>
            )}
            <button
              onClick={handleLogout}
              className="mt-2 inline-flex items-center gap-2 text-xs bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3 py-2 rounded-lg hover:opacity-90 justify-center"
            >
              <FiLogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
