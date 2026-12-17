
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://fleet-fuel-backend-ih5h.onrender.com/api"
).replace(/\/+$/, "");

type Vehicle = {
  id: number;
  plate: string;
};

type FuelLog = {
  id: number;
  vehicle: number | Vehicle;
  litres: number | string;
  km: number | string;
  log_date: string;
  created_at?: string;
};

function getList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];

  if (
    data &&
    typeof data === "object" &&
    "results" in data &&
    Array.isArray((data as { results: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }

  return [];
}

async function getResponseError(response: Response): Promise<string> {
  const data = await response.json().catch(() => null);

  return (
    data?.km?.[0] ||
    data?.litres?.[0] ||
    data?.vehicle?.[0] ||
    data?.log_date?.[0] ||
    data?.detail ||
    data?.non_field_errors?.[0] ||
    `Request failed (${response.status}). Please try again.`
  );
}

export default function FuelLogsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [litres, setLitres] = useState("");
  const [km, setKm] = useState("");
  const [logDate, setLogDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getAuthHeaders = useCallback(async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    return {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    };
  }, []);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const headers = await getAuthHeaders();

      const [vehiclesResponse, logsResponse] = await Promise.all([
        fetch(`${API_URL}/vehicles/`, {
          headers,
          cache: "no-store",
        }),
        fetch(`${API_URL}/fuel-logs/`, {
          headers,
          cache: "no-store",
        }),
      ]);

      if (!vehiclesResponse.ok) {
        throw new Error(await getResponseError(vehiclesResponse));
      }

      if (!logsResponse.ok) {
        throw new Error(await getResponseError(logsResponse));
      }

      const vehiclesData = await vehiclesResponse.json();
      const logsData = await logsResponse.json();

      setVehicles(getList<Vehicle>(vehiclesData));
      setFuelLogs(getList<FuelLog>(logsData));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load fuel records. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!vehicleId || !litres || !km || !logDate) {
      setError("Please complete all fields.");
      return;
    }

    const fuelAmount = Number(litres);
    const odometer = Number(km);

    if (
      !Number.isFinite(fuelAmount) ||
      !Number.isFinite(odometer) ||
      fuelAmount <= 0 ||
      odometer <= 0
    ) {
      setError(
        "Fuel litres and odometer reading must be greater than zero."
      );
      return;
    }

    setSaving(true);

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/fuel-logs/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          vehicle: Number(vehicleId),
          litres: fuelAmount,
          km: odometer,
          log_date: logDate,
        }),
      });

      if (!response.ok) {
        throw new Error(await getResponseError(response));
      }

      setSuccess("Fuel record saved successfully.");
      setLitres("");
      setKm("");
      setLogDate(new Date().toISOString().slice(0, 10));

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the fuel record."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleRefresh() {
    setLoading(true);
    setError("");
    setSuccess("");
    void loadData();
  }

  function getVehicleName(vehicle: number | Vehicle) {
    if (typeof vehicle === "object" && vehicle !== null) {
      return vehicle.plate;
    }

    return (
      vehicles.find((item) => item.id === vehicle)?.plate ||
      `Vehicle #${vehicle}`
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6ff] px-5 py-8 text-[#101b3b] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-sm font-semibold text-blue-600">
              ← Back to Home
            </Link>
            <h1 className="mt-3 text-3xl font-extrabold">Fuel Tracking</h1>
            <p className="mt-2 text-slate-600">
              Record fuel refills and monitor vehicle fuel activity.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="rounded-lg border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Records"}
          </button>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <section className="mb-10 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold">Add Fuel Record</h2>
          <p className="mt-2 text-sm text-slate-500">
            Enter the fuel refill information below.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Vehicle
              </label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 outline-none focus:border-blue-500"
              >
                <option value="">Select vehicle</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.plate}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Fuel (Litres)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                placeholder="e.g. 40"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Odometer (KM)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={km}
                onChange={(e) => setKm(e.target.value)}
                placeholder="e.g. 125000"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Refill Date
              </label>
              <input
                type="date"
                value={logDate}
                onFocus={() => {
                  if (!logDate) {
                    setLogDate(new Date().toISOString().slice(0, 10));
                  }
                }}
                onChange={(e) => setLogDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={saving || loading || vehicles.length === 0 || !logDate}
                className="rounded-lg bg-blue-600 px-7 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Fuel Record"}
              </button>
            </div>
          </form>

          {vehicles.length === 0 && !loading && (
            <p className="mt-4 text-sm text-amber-700">
              No vehicles are available. Add a vehicle before recording fuel.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Fuel Records</h2>
              <p className="mt-1 text-sm text-slate-500">
                View recorded fuel refills and odometer readings.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
              {fuelLogs.length} Records
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-slate-500">
              Loading fuel records...
            </p>
          ) : fuelLogs.length === 0 ? (
            <div className="rounded-xl bg-slate-50 px-5 py-12 text-center">
              <p className="font-semibold text-slate-700">
                No fuel records found.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Add your first fuel record using the form above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-4 font-semibold">Vehicle</th>
                    <th className="px-4 py-4 font-semibold">Fuel (L)</th>
                    <th className="px-4 py-4 font-semibold">Odometer (KM)</th>
                    <th className="px-4 py-4 font-semibold">Refill Date</th>
                  </tr>
                </thead>

                <tbody>
                  {fuelLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-4 py-4 font-bold">
                        {getVehicleName(log.vehicle)}
                      </td>
                      <td className="px-4 py-4">
                        {Number(log.litres).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        {Number(log.km).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        {new Date(
                          `${log.log_date.slice(0, 10)}T00:00:00`
                        ).toLocaleDateString()}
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
