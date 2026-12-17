
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../../lib/supabase";

type Driver = {
  id: number;
  full_name: string;
  phone: string;
  email: string | null;
  license_number: string;
  license_expiry: string | null;
  status: string;
  created_at?: string;
};

type DriverForm = {
  full_name: string;
  phone: string;
  email: string;
  license_number: string;
  license_expiry: string;
  status: string;
};

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://fleet-fuel-backend-ih5h.onrender.com/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE}/drivers/`;

const emptyForm: DriverForm = {
  full_name: "",
  phone: "",
  email: "",
  license_number: "",
  license_expiry: "",
  status: "Active",
};

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw new Error("Unable to retrieve your login session. Please sign in again.");
  }

  if (!session?.access_token) {
    throw new Error("You are not logged in. Please sign in first.");
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

async function getErrorMessage(response: Response): Promise<string> {
  const data = await response.json().catch(() => null);

  return (
    data?.phone?.[0] ||
    data?.email?.[0] ||
    data?.license_number?.[0] ||
    data?.full_name?.[0] ||
    data?.detail ||
    "Something went wrong. Please try again."
  );
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [form, setForm] = useState<DriverForm>(emptyForm);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDrivers = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();

      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data: unknown = await response.json();

      if (Array.isArray(data)) {
        setDrivers(data as Driver[]);
      } else if (
        data &&
        typeof data === "object" &&
        "results" in data &&
        Array.isArray(data.results)
      ) {
        setDrivers(data.results as Driver[]);
      } else {
        setDrivers([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load drivers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initializeDrivers() {
      try {
        const headers = await getAuthHeaders();

        const response = await fetch(API_URL, {
          method: "GET",
          headers,
        });

        if (!response.ok) {
          throw new Error(await getErrorMessage(response));
        }

        const data: unknown = await response.json();

        if (cancelled) return;

        if (Array.isArray(data)) {
          setDrivers(data as Driver[]);
        } else if (
          data &&
          typeof data === "object" &&
          "results" in data &&
          Array.isArray(data.results)
        ) {
          setDrivers(data.results as Driver[]);
        } else {
          setDrivers([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load drivers. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initializeDrivers();

    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(field: keyof DriverForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function prepareDriverData() {
    return {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      license_number: form.license_number.trim(),
      license_expiry: form.license_expiry || null,
      status: form.status,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.license_number.trim()
    ) {
      setError(
        "Please complete the full name, phone number and licence number."
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const url = editingDriver
        ? `${API_URL}${editingDriver.id}/`
        : API_URL;

      const response = await fetch(url, {
        method: editingDriver ? "PATCH" : "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prepareDriverData()),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setForm(emptyForm);

      setSuccess(
        editingDriver
          ? "Driver updated successfully!"
          : "Driver registered successfully!"
      );

      setEditingDriver(null);
      await loadDrivers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving the driver."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(driver: Driver) {
    setEditingDriver(driver);

    setForm({
      full_name: driver.full_name,
      phone: driver.phone,
      email: driver.email || "",
      license_number: driver.license_number,
      license_expiry: driver.license_expiry || "",
      status: driver.status,
    });

    setError("");
    setSuccess("");
  }

  function cancelEditing() {
    setEditingDriver(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  async function handleDeleteDriver(driver: Driver) {
    const confirmed = window.confirm(
      `Are you sure you want to delete driver ${driver.full_name}?`
    );

    if (!confirmed) return;

    setDeletingId(driver.id);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}${driver.id}/`, {
        method: "DELETE",
        headers,
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setSuccess(`${driver.full_name} deleted successfully.`);
      await loadDrivers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while deleting the driver."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen p-5 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Fleet Management
            </p>
            <h1 className="mt-1 text-3xl font-bold">Drivers</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Register and manage your fleet drivers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadDrivers()}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </header>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        {success && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
            {success}
          </p>
        )}

        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold">
            {editingDriver ? "Edit Driver" : "Register a Driver"}
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter personal and driving licence information for the driver.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  placeholder="Enter driver's full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="Example: 0788000000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="driver@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Driving Licence Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.license_number}
                  onChange={(e) => updateField("license_number", e.target.value)}
                  placeholder="Enter licence number"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Licence Expiry Date
                </label>
                <input
                  type="date"
                  value={form.license_expiry}
                  onChange={(e) => updateField("license_expiry", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Employment Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingDriver
                    ? "Save Changes"
                    : "+ Register Driver"}
              </button>

              {editingDriver && (
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 p-6">
            <div>
              <h2 className="text-xl font-bold">Registered Drivers</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Drivers currently stored in your database.
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {drivers.length} Drivers
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              Loading drivers...
            </p>
          ) : drivers.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No drivers found. Register your first driver above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Full Name</th>
                    <th className="px-6 py-4">Phone</th>
                    <th className="px-6 py-4">Licence Number</th>
                    <th className="px-6 py-4">Expiry Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {drivers.map((driver) => (
                    <tr
                      key={driver.id}
                      className="border-t border-slate-200 dark:border-slate-800"
                    >
                      <td className="px-6 py-4">{driver.id}</td>
                      <td className="px-6 py-4 font-semibold">
                        {driver.full_name}
                        {driver.email && (
                          <p className="mt-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                            {driver.email}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">{driver.phone}</td>
                      <td className="px-6 py-4">{driver.license_number}</td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                        {driver.license_expiry
                          ? new Date(
                              `${driver.license_expiry}T00:00:00`
                            ).toLocaleDateString()
                          : "Not provided"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            driver.status === "Active"
                              ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {driver.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(driver)}
                            className="rounded-md bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteDriver(driver)}
                            disabled={deletingId === driver.id}
                            className="rounded-md bg-red-100 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-200 disabled:opacity-50 dark:bg-red-950 dark:text-red-300"
                          >
                            {deletingId === driver.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
