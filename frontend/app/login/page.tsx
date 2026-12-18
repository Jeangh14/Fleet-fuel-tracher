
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
          <label className="mb-1 block text-sm font-medium text-slate-700">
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
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Password
          </label>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-16 text-slate-900 outline-none focus:border-blue-500"
              placeholder="Enter your password"
            />

            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-sm font-bold text-blue-800 hover:bg-blue-50"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <div className="mt-3 text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
              className="rounded-md bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800 underline decoration-2 underline-offset-4 transition hover:bg-blue-100 hover:text-blue-950 disabled:opacity-50"
            >
              Forgot Password?
            </button>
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
