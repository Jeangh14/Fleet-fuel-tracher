
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function handlePageShow() {
      setLoading(false);
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setMessage(error?.message || "Unable to sign in.");
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setMessage(
          "Your account profile could not be found. Please contact the administrator."
        );
        setLoading(false);
        return;
      }

      if (profile.role === "fleet_manager") {
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (profile.role === "driver") {
        router.replace("/driver/dashboard");
        router.refresh();
        return;
      }

      await supabase.auth.signOut();
      setMessage("Your account does not have an authorized role.");
      setLoading(false);
    } catch {
      setMessage("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setMessage("Please enter your email address first.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) {
        setMessage(error.message);
      } else {
        setMessage(
          "Password reset email sent. Please check your inbox and spam folder."
        );
      }
    } catch {
      setMessage("Unable to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleGoBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  function handleKeyboardClick(
    event: React.KeyboardEvent<HTMLSpanElement | HTMLDivElement>,
    action: () => void
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md space-y-5 rounded-xl bg-white p-8 shadow-lg"
      >
        <button
          type="button"
          onClick={handleGoBack}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          ← Go Back
        </button>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Fleet Fuel Tracker
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to your account
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-slate-700">
            Email address
          </label>

          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-slate-700">
            Password
          </label>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-14 text-slate-900 outline-none focus:border-blue-500"
              placeholder="Enter your password"
            />

            <span
              role="button"
              tabIndex={0}
              onClick={() => setShowPassword((previous) => !previous)}
              onKeyDown={(event) =>
                handleKeyboardClick(event, () =>
                  setShowPassword((previous) => !previous)
                )
              }
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              title={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "36px",
                height: "36px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                backgroundColor: "transparent",
                border: "none",
                borderRadius: "0",
                padding: "0",
                color: "#334155",
                cursor: "pointer",
                boxShadow: "none",
                outline: "none",
              }}
            >
              {showPassword ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                  <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.3 3.3" />
                  <path d="M6.2 6.2C3.9 7.7 2.8 10 2.5 12c1 2.5 4.5 7 9.5 7 1.2 0 2.3-.2 3.3-.7" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </span>
          </div>

          <div className="mt-3 flex justify-end">
            <div
              role="button"
              tabIndex={loading ? -1 : 0}
              aria-disabled={loading}
              onClick={() => {
                if (!loading) handleForgotPassword();
              }}
              onKeyDown={(event) =>
                handleKeyboardClick(event, () => {
                  if (!loading) handleForgotPassword();
                })
              }
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "11px 18px",
                border: "2px solid #1d4ed8",
                borderRadius: "9px",
                background: "#ffffff",
                backgroundColor: "#ffffff",
                color: "#1d4ed8",
                fontSize: "14px",
                fontWeight: 800,
                textDecoration: "underline",
                textUnderlineOffset: "4px",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.5 : 1,
                boxShadow: "none",
              }}
            >
              Forgot Password?
            </div>
          </div>
        </div>

        {message && (
          <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Please wait..." : "Sign In"}
        </button>

        <p className="text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <a href="/signup" className="font-semibold text-blue-600 underline">
            Sign Up
          </a>
        </p>
      </form>
    </main>
  );
}
