import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, AlertCircle, FlaskConical, Loader2, LogIn } from "lucide-react";
import DemoBanner from "../components/layout/DemoBanner.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Unable to sign in. Check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setDemoLoading(true);
    try {
      await demoLogin();
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Demo login is unavailable right now.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="card max-w-md w-full p-6 sm:p-8">
          <Link to="/" className="flex items-center justify-center gap-2 mb-6">
            <div className="h-9 w-9 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">ReportSaathi</span>
          </Link>

          <h1 className="text-xl font-bold text-slate-900 text-center">Sign in to your account</h1>
          <p className="mt-1 text-xs text-slate-500 text-center">
            Use synthetic demo credentials only — no real patient accounts.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                className="input-field"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={loading || demoLoading} className="btn-primary w-full">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Sign In
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] uppercase tracking-wider text-slate-400">or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading || demoLoading}
            className="btn-secondary w-full"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            ) : (
              <FlaskConical className="h-4 w-4 text-indigo-600" />
            )}
            Try Fictional Demo Account
          </button>

          <p className="mt-5 text-center text-xs text-slate-600">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-medium text-teal-700 hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
