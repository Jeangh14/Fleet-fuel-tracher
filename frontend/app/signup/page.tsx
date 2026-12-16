
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";

type AccountType = "driver" | "manager";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("driver");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (accountType === "manager") {
      setMessage(
        "Fleet Manager registration requires administrator authorization. Please contact your system administrator."
      );
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: "driver",
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage(
        "Registration successful! Check your email if confirmation is required."
      );

      router.push("/login");
    } catch {
      setMessage("Something went wrong. Please try again.");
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
    <main className="flex min-h-screen items-center justify-center bg-white px-4 text-black dark:bg-black dark:text-white">
      <form
        onSubmit={handleSignup}
        className="w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-700 dark:bg-slate-950"
      >
        <button
          type="button"
          onClick={handleGoBack}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          ← Go Back
        </button>

        <div className="text-center">
          <h1 className="text-2xl font-bold">
            Fleet Fuel Tracker
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Create your account
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Full name
          </label>

          <input
            type="text"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-slate-600 dark:border-slate-600 dark:bg-black dark:text-white"
            placeholder="Enter your full name"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Email address
          </label>

          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-slate-600 dark:border-slate-600 dark:bg-black dark:text-white"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Password
          </label>

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-slate-600 dark:border-slate-600 dark:bg-black dark:text-white"
            placeholder="At least 6 characters"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Account type
          </label>

          <select
            value={accountType}
            onChange={(event) =>
              setAccountType(event.target.value as AccountType)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-slate-600 dark:border-slate-600 dark:bg-black dark:text-white"
          >
            <option value="driver">Driver</option>
            <option value="manager">Fleet Manager</option>
          </select>
        </div>

        {accountType === "manager" && (
          <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Fleet Manager accounts require administrator authorization.
            Please contact your system administrator.
          </p>
        )}

        {message && (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-black px-4 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-slate-200"
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>

        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{" "}
          <a href="/login" className="font-semibold underline">
            Sign in
          </a>
        </p>
      </form>
    </main>
  );
}
