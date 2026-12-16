
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type DriverProfile = {
  full_name: string | null;
  role: string;
};

export default function DriverDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const updateTheme = () => {
      setDark(document.documentElement.classList.contains("dark"));
    };

    updateTheme();

    window.addEventListener("fleet-theme-change", updateTheme);
    window.addEventListener("storage", updateTheme);

    return () => {
      window.removeEventListener("fleet-theme-change", updateTheme);
      window.removeEventListener("storage", updateTheme);
    };
  }, []);

  useEffect(() => {
    async function loadDriverProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .single();

        if (error || !data) {
          setMessage(
            "Unable to load your driver profile. Please contact the administrator."
          );
          setLoading(false);
          return;
        }

        if (data.role !== "driver") {
          router.replace("/dashboard");
          return;
        }

        setProfile(data);
      } catch {
        setMessage("Something went wrong while loading your profile.");
      } finally {
        setLoading(false);
      }
    }

    loadDriverProfile();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const page = dark
    ? "min-h-screen bg-[#090909] text-white"
    : "min-h-screen bg-[#f4f7fb] text-[#172033]";

  const header = dark
    ? "border-b border-[#404040] bg-[#171717]"
    : "border-b border-[#e5eaf1] bg-white";

  const card = dark
    ? "rounded-xl border border-[#404040] bg-[#171717] p-6 shadow-sm"
    : "rounded-xl border border-[#e5eaf1] bg-white p-6 shadow-sm";

  const heading = dark ? "text-white" : "text-[#172033]";
  const muted = dark ? "text-[#b3b3b3]" : "text-[#68758b]";

  const logoutButton = dark
    ? "border-red-900 text-red-400 hover:bg-red-950"
    : "border-red-200 text-red-600 hover:bg-red-50";

  if (loading) {
    return (
      <main className={`${page} flex items-center justify-center`}>
        <p className={muted}>Loading your dashboard...</p>
      </main>
    );
  }

  if (message) {
    return (
      <main className={`${page} flex items-center justify-center p-6`}>
        <div className={`${card} text-center`}>
          <p className="text-red-500">{message}</p>
          <button
            onClick={handleLogout}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            Sign Out
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className={page}>
      <header className={`${header} px-6 py-5`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="block">
            <h1 className="text-xl font-bold text-blue-600">
              Fleet Fuel Tracker
            </h1>
            <p className={`mt-1 text-xs ${muted}`}>Driver Portal</p>
          </Link>

          <button
            onClick={handleLogout}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${logoutButton}`}
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <p className="text-sm font-medium text-blue-600">
            Driver Dashboard
          </p>

          <h2 className={`mt-2 text-3xl font-bold ${heading}`}>
            Welcome, {profile?.full_name || "Driver"}!
          </h2>

          <p className={`mt-2 ${muted}`}>
            Manage your assigned vehicle and fuel records.
          </p>
        </div>

        <div
          className={`mb-8 rounded-xl border p-5 ${
            dark
              ? "border-blue-900 bg-[#172554]"
              : "border-blue-100 bg-[#eff6ff]"
          }`}
        >
          <h3
            className={
              dark
                ? "font-semibold text-blue-200"
                : "font-semibold text-blue-900"
            }
          >
            Your Account
          </h3>

          <p
            className={`mt-2 text-sm ${
              dark ? "text-blue-300" : "text-blue-800"
            }`}
          >
            Account type: Driver
          </p>

          <p
            className={`mt-1 text-sm ${
              dark ? "text-blue-300" : "text-blue-800"
            }`}
          >
            Access: Personal driver information and fuel activities.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className={card}>
            <div className="text-3xl">🚚</div>
            <h3 className={`mt-4 font-semibold ${heading}`}>My Vehicle</h3>
            <p className={`mt-2 text-sm ${muted}`}>
              View your assigned vehicle details.
            </p>
            <p className={`mt-3 text-xs ${muted}`}>
              Vehicle information will be connected next.
            </p>
          </div>

          <div className={card}>
            <div className="text-3xl">⛽</div>
            <h3 className={`mt-4 font-semibold ${heading}`}>Fuel Records</h3>
            <p className={`mt-2 text-sm ${muted}`}>
              Record and review your fuel activities.
            </p>
            <p className={`mt-3 text-xs ${muted}`}>
              Fuel recording will be connected next.
            </p>
          </div>

          <div className={card}>
            <div className="text-3xl">📊</div>
            <h3 className={`mt-4 font-semibold ${heading}`}>
              My Fuel History
            </h3>
            <p className={`mt-2 text-sm ${muted}`}>
              Review your previous fuel entries.
            </p>
            <p className={`mt-3 text-xs ${muted}`}>
              Personal fuel history will be connected next.
            </p>
          </div>
        </div>

        <div className={`${card} mt-8`}>
          <h3 className={`text-lg font-semibold ${heading}`}>
            Driver Information
          </h3>
          <p className={`mt-2 text-sm ${muted}`}>
            Your personal driver information and assigned vehicle details
            will appear here.
          </p>
        </div>
      </main>
    </div>
  );
}
