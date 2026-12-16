
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function SettingsPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [unit, setUnit] = useState("Litres");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setEmail(user.email ?? "");
        setFullName(
          user.user_metadata?.full_name ??
          user.user_metadata?.name ??
          ""
        );
      }
    }

    loadProfile();
  }, []);

  async function updateProfile() {
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Profile updated successfully.");
    }
  }

  async function changePassword() {
    const newPassword = prompt("Enter your new password:");

    if (!newPassword) return;

    if (newPassword.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setMessage(
      error ? error.message : "Password changed successfully."
    );
  }

  async function signOut() {
    const confirmed = confirm("Are you sure you want to sign out?");

    if (!confirmed) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      router.push("/login");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="mt-2 text-gray-500">
          Manage your account and system preferences.
        </p>
      </div>

      {message && (
        <div className="rounded-lg bg-blue-50 p-4 text-blue-700">
          {message}
        </div>
      )}

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">Profile Settings</h2>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Full Name
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              value={email}
              readOnly
              className="w-full rounded-lg border bg-gray-100 p-3"
            />
          </div>

          <button
            onClick={updateProfile}
            className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
          >
            Save Profile
          </button>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">Account Security</h2>

        <button
          onClick={changePassword}
          className="rounded-lg border px-5 py-3 hover:bg-gray-50"
        >
          Change Password
        </button>
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold">System Preferences</h2>

        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium">
            Date Format
          </label>
          <select
            value={dateFormat}
            onChange={(e) => setDateFormat(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option>DD/MM/YYYY</option>
            <option>MM/DD/YYYY</option>
            <option>YYYY-MM-DD</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Fuel Unit
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option>Litres</option>
            <option>Gallons</option>
          </select>
        </div>

        <p className="mt-3 text-sm text-gray-500">
          Preferences are not yet saved across sessions.
        </p>
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-semibold">About the System</h2>
        <p className="text-gray-600">Fleet Fuel Tracker</p>
        <p className="text-sm text-gray-500">
          Fleet Management System · Version 1.0
        </p>
      </section>

      <section className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-semibold text-red-600">
          Sign Out
        </h2>
        <button
          onClick={signOut}
          className="rounded-lg bg-red-600 px-5 py-3 text-white hover:bg-red-700"
        >
          Sign Out
        </button>
      </section>
    </div>
  );
}
