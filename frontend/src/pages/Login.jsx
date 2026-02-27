import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMail, FiLock, FiEye, FiEyeOff, FiChevronDown } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup
} from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { email: "admin@intellidocs.ai", password: "Admin@123", role: "admin" },
  { email: "manager@intellidocs.ai", password: "Manager@123", role: "manager" },
  { email: "staff@intellidocs.ai", password: "Staff@123", role: "staff" },
  { email: "viewer@intellidocs.ai", password: "Viewer@123", role: "viewer" }
];

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showDemo, setShowDemo] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { loginAsMock } = useAuth();
  const googleProvider = new GoogleAuthProvider();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    } catch (err) {
      const demo = DEMO_ACCOUNTS.find(
        (acc) => acc.email === email && acc.password === password
      );
      if (demo && loginAsMock) {
        loginAsMock({
          email: demo.email,
          role: demo.role,
          name: demo.email.split("@")[0]
        });
        const from = location.state?.from?.pathname || "/dashboard";
        navigate(from, { replace: true });
        setLoading(false);
        return;
      }
      setError(err.message || "Failed to sign in. Please check your credentials.");
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Failed to sign in with Google.");
    } finally {
      setLoading(false);
    }
  };

  const useDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  const handleResetPassword = async () => {
    setError("");
    setInfo("");
    if (!email) {
      setError("Enter your email above and then click “Forgot password?”.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setInfo("Password reset link sent to your email.");
    } catch (err) {
      setError(err.message || "Failed to send reset email. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#0a0a1a]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -bottom-40 w-80 h-80 bg-gradient-to-tr from-orange-500/40 via-pink-500/30 to-purple-500/40 rounded-full blur-3xl" />
        <div className="absolute -right-32 -top-32 w-96 h-96 bg-gradient-to-bl from-indigo-500/40 via-sky-500/30 to-emerald-400/40 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative w-full max-w-md px-4 sm:px-0"
      >
        <motion.div
          initial={{ opacity: 0.8, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.05 }}
          className="absolute -inset-0.5 bg-gradient-to-br from-orange-500/60 via-pink-500/60 to-purple-600/60 blur-2xl opacity-80"
        />
        <div className="relative bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-6 sm:p-8 shadow-[0_18px_60px_rgba(15,23,42,0.8)]">
          <div className="flex flex-col items-center gap-2 mb-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight bg-gradient-to-r from-indigo-200 via-sky-200 to-violet-300 bg-clip-text text-transparent">
              IntelliDocs
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 max-w-xs">
              Enterprise Knowledge Management Platform for high-velocity teams.
            </p>
          </div>

          {(error || info) && (
            <div
              className={`mb-4 rounded-lg px-3 py-2 text-sm ${
                error
                  ? "bg-red-500/10 border border-red-500/30 text-red-300"
                  : "bg-emerald-500/10 border border-emerald-500/30 text-emerald-200"
              }`}
            >
              {error || info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm text-gray-300">Work Email</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                  <FiMail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg pl-9 pr-3 py-2 w-full text-sm"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-300">Password</label>
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                  <FiLock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 rounded-lg pl-9 pr-9 py-2 w-full text-sm"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-pink-500/30 hover:translate-y-0.5 transition-all disabled:opacity-60 text-sm font-semibold mt-2"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
              )}
              <span>{loading ? "Signing you in..." : "Sign In"}</span>
            </button>
          </form>

          <div className="mt-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] text-gray-500">or continue with</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-white/95 text-gray-900 px-4 py-2 rounded-xl text-sm font-medium hover:bg-white shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-60"
            >
              <FcGoogle className="w-5 h-5" />
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowDemo((s) => !s)}
              className="flex items-center justify-between w-full text-xs text-gray-300 bg-white/5 border border-white/10 rounded-lg px-3 py-2 hover:border-indigo-500/60"
            >
              <span>Demo Accounts</span>
              <FiChevronDown
                className={`w-4 h-4 transition-transform ${showDemo ? "rotate-180" : ""}`}
              />
            </button>
            <AnimatePresence initial={false}>
              {showDemo && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 text-[11px] text-gray-300 bg-white/5 border border-white/10 rounded-lg">
                    <div className="grid grid-cols-3 gap-2 px-3 py-2 border-b border-white/5 text-gray-400">
                      <span>Account</span>
                      <span>Password</span>
                      <span className="text-right">Action</span>
                    </div>
                    {DEMO_ACCOUNTS.map((acc) => (
                      <div
                        key={acc.email}
                        className="grid grid-cols-3 gap-2 px-3 py-2 items-center border-t border-white/5"
                      >
                        <div className="flex flex-col">
                          <span className="font-mono">{acc.email}</span>
                          <span className="text-[10px] text-indigo-300 capitalize">
                            {acc.role} role
                          </span>
                        </div>
                        <span className="font-mono text-gray-400">{acc.password}</span>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => useDemoAccount(acc)}
                            className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-2 py-1 rounded-md text-[11px] hover:opacity-90"
                          >
                            Use
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-4 text-[11px] sm:text-xs text-gray-400 text-center">
            Don&apos;t have an account yet?{" "}
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="text-indigo-300 hover:text-indigo-200 underline-offset-2 underline"
            >
              Create one
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
