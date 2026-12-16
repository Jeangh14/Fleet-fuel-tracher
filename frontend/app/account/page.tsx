
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Profile = {
  full_name: string | null;
  role: "fleet_manager" | "driver";
};

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        if (active) {
          setMessage("Please sign in to view your account.");
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else {
        setProfile(data as Profile);
      }

      setLoading(false);
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return <main className="p-10">Loading account...</main>;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-lg rounded-xl bg-white p-8 shadow-lg">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">
          My Fleet Fuel Tracker Account
        </h1>

        {profile ? (
          <div className="space-y-4">
            <p>
              <strong>Full name:</strong> {profile.full_name || "Not provided"}
            </p>

            <p>
              <strong>Role:</strong>{" "}
              <span className="font-semibold text-blue-700">
                {profile.role === "fleet_manager"
                  ? "Fleet Manager"
                  : "Driver"}
              </span>
            </p>

            <button
              onClick={handleLogout}
              className="w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <p className="text-red-600">{message}</p>
        )}
      </div>
    </main>
  );
}
