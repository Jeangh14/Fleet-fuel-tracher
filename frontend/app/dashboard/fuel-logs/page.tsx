
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../../lib/supabase";

type Vehicle = {
  id: number;
  plate: string;
};

type Driver = {
  id: number;
  full_name: string;
  status: string;
};

type FuelLog = {
  id: number;
  vehicle: number;
  driver_id: number | null;
  driver_name: string | null;
  litres: string | number;
  km: string | number;
  log_date: string;
};

type ConsumptionRecord = {
  vehicle: string;
  fuel_log_id: number;
  driver_id?: number | null;
  driver_name?: string | null;
  litres: number;
  km: number;
  consumption: number | null;
  is_outlier: boolean;
};

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://fleet-fuel-backend-ih5h.onrender.com/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE}/`;

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error("Please sign in again to continue.");
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

function getActiveDrivers(drivers: Driver[]): Driver[] {
  return drivers.filter(
    (driver) =>
      String(driver.status ?? "").trim().toLowerCase() === "active"
  );
}

export default function FuelLogsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [consumptionRecords, setConsumptionRecords] = useState<ConsumptionRecord[]>([]);

  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [litres, setLitres] = useState("");
  const [km, setKm] = useState("");
  const [logDate, setLogDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const activeDrivers = getActiveDrivers(drivers);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const headers = await getAuthHeaders();

        const [
          vehicleResponse,
          driverResponse,
          logResponse,
          consumptionResponse,
        ] = await Promise.all([
          fetch(`${API_URL}vehicles/`, { headers }),
          fetch(`${API_URL}drivers/`, { headers }),
          fetch(`${API_URL}fuel-logs/`, { headers }),
          fetch(`${API_URL}fuel-consumption/`, { headers }),
        ]);

        if (
          !vehicleResponse.ok ||
          !driverResponse.ok ||
          !logResponse.ok ||
          !consumptionResponse.ok
        ) {
          throw new Error("Could not load application data. Please refresh.");
        }

        const vehicleData = await vehicleResponse.json();
        const driverData = await driverResponse.json();
        const logData = await logResponse.json();
        const consumptionData = await consumptionResponse.json();

        if (active) {
          setVehicles(
            Array.isArray(vehicleData)
              ? vehicleData
              : vehicleData.results ?? []
          );

          setDrivers(
            Array.isArray(driverData)
              ? driverData
              : driverData.results ?? []
          );

          setFuelLogs(
            Array.isArray(logData)
              ? logData
              : logData.results ?? []
          );

          setConsumptionRecords(
            Array.isArray(consumptionData) ? consumptionData : []
          );

          setLogDate(new Date().toISOString().split("T")[0]);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, []);

  async function refreshFuelData() {
    const headers = await getAuthHeaders();

    const [logResponse, consumptionResponse] = await Promise.all([
      fetch(`${API_URL}fuel-logs/`, { headers }),
      fetch(`${API_URL}fuel-consumption/`, { headers }),
    ]);

    if (!logResponse.ok || !consumptionResponse.ok) {
      throw new Error("Could not refresh fuel records.");
    }

    const logData = await logResponse.json();
    const consumptionData = await consumptionResponse.json();

    setFuelLogs(
      Array.isArray(logData) ? logData : logData.results ?? []
    );

    setConsumptionRecords(
      Array.isArray(consumptionData) ? consumptionData : []
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!vehicleId || !driverId || !litres || !km || !logDate) {
      setError("Please complete all fields.");
      return;
    }

    if (Number(litres) <= 0 || Number(km) <= 0) {
      setError("Litres and kilometres must be greater than zero.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}fuel-logs/`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehicle: Number(vehicleId),
          driver_id: Number(driverId),
          litres: Number(litres),
          km: Number(km),
          log_date: logDate,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          data?.detail ||
          data?.driver_id?.[0] ||
          data?.vehicle?.[0] ||
          data?.litres?.[0] ||
          data?.km?.[0] ||
          "Unable to save fuel record.";

        throw new Error(message);
      }

      setLitres("");
      setKm("");
      setDriverId("");
      setSuccess("Fuel record saved successfully!");

      await refreshFuelData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen p-5 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Fleet Management
          </p>
          <h1 className="mt-1 text-3xl font-bold">Fuel Logs</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Record fuel purchases and monitor vehicle fuel consumption.
          </p>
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
          <h2 className="text-xl font-bold">Record Fuel Purchase</h2>

          <form onSubmit={handleSubmit} className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Vehicle</label>
              <select
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                required
              >
                <option value="">Select a vehicle</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.plate}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Responsible Driver
              </label>
              <select
                value={driverId}
                onChange={(event) => setDriverId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                required
              >
                <option value="">Select a driver</option>
                {activeDrivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name}
                  </option>
                ))}
              </select>

              {activeDrivers.length === 0 && (
                <p className="mt-2 text-sm text-amber-600">
                  No active drivers found. Check the Drivers page.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Fuel (Litres)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={litres}
                onChange={(event) => setLitres(event.target.value)}
                placeholder="Example: 45"
                className="w-full rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Kilometres (Odometer)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={km}
                onChange={(event) => setKm(event.target.value)}
                placeholder="Example: 23500"
                className="w-full rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Record Date</label>
              <input
                type="date"
                value={logDate}
                onChange={(event) => setLogDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                required
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving || vehicles.length === 0 || activeDrivers.length === 0}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Fuel Record"}
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="p-6">
            <h2 className="text-xl font-bold">Fuel History & Consumption</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Fuel consumption is calculated using consecutive odometer readings.
            </p>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-slate-500">Loading fuel records...</p>
          ) : fuelLogs.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No fuel records found yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="px-6 py-4">Vehicle</th>
                    <th className="px-6 py-4">Driver</th>
                    <th className="px-6 py-4">Litres</th>
                    <th className="px-6 py-4">Kilometres</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Consumption</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fuelLogs.map((log) => {
                    const vehicle = vehicles.find((item) => item.id === log.vehicle);
                    const consumptionRecord = consumptionRecords.find(
                      (record) => record.fuel_log_id === log.id
                    );

                    return (
                      <tr
                        key={log.id}
                        className="border-t border-slate-200 dark:border-slate-800"
                      >
                        <td className="px-6 py-4 font-semibold">
                          {vehicle?.plate ?? `Vehicle #${log.vehicle}`}
                        </td>
                        <td className="px-6 py-4">
                          {log.driver_name ?? "Not assigned"}
                        </td>
                        <td className="px-6 py-4">{log.litres}</td>
                        <td className="px-6 py-4">{log.km}</td>
                        <td className="px-6 py-4">{log.log_date}</td>
                        <td className="px-6 py-4 font-semibold">
                          {consumptionRecord?.consumption != null
                            ? `${consumptionRecord.consumption.toFixed(2)} L/100 km`
                            : "Not available"}
                        </td>
                        <td className="px-6 py-4">
                          {consumptionRecord?.is_outlier ? (
                            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
                              High consumption
                            </span>
                          ) : consumptionRecord?.consumption != null ? (
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-950 dark:text-green-300">
                              Normal
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              Awaiting next record
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
