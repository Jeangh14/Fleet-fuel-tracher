
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

const API_BASE = "http://127.0.0.1:8000/api";

type Vehicle = {
  id: number;
  plate: string;
};

type FuelLog = {
  id: number;
  vehicle: number | string;
  litres: number | string;
  km: number | string;
  log_date?: string;
  date?: string;
};

type ConsumptionRecord = {
  vehicle: string;
  fuel_log_id: number;
  litres: number;
  km: number;
  distance_km: number | null;
  consumption: number | null;
  is_outlier: boolean;
};

type Period = "all" | "week" | "7" | "month" | "30";

const periodOptions: { label: string; value: Period }[] = [
  { label: "All Time", value: "all" },
  { label: "This Week", value: "week" },
  { label: "Last 7 Days", value: "7" },
  { label: "This Month", value: "month" },
  { label: "Last 30 Days", value: "30" },
];

function getPeriodStart(period: Period, now: Date): Date | null {
  const start = new Date(now);

  if (period === "all") return null;

  if (period === "week") {
    const day = start.getDay();
    const difference = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - difference);
  } else if (period === "7") {
    start.setDate(start.getDate() - 6);
  } else if (period === "month") {
    start.setDate(1);
  } else if (period === "30") {
    start.setDate(start.getDate() - 29);
  }

  start.setHours(0, 0, 0, 0);
  return start;
}

function formatNumber(value: number, decimals = 2) {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function AnalyticsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [consumption, setConsumption] = useState<ConsumptionRecord[]>([]);

  const [period, setPeriod] = useState<Period>("all");
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // Set the current date after mounting without setting state
  // synchronously inside the effect.
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setCurrentDate(new Date());
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // Detect light and dark themes.
  useEffect(() => {
    const checkTheme = () => {
      setDarkMode(
        document.documentElement.classList.contains("dark")
      );
    };

    checkTheme();

    const observer = new MutationObserver(checkTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Load analytics data from Django.
  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.access_token) {
          throw new Error("Please log in to view analytics.");
        }

        const headers = {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        };

        const [
          vehiclesResponse,
          logsResponse,
          consumptionResponse,
        ] = await Promise.all([
          fetch(`${API_BASE}/vehicles/`, { headers }),
          fetch(`${API_BASE}/fuel-logs/`, { headers }),
          fetch(`${API_BASE}/fuel-consumption/`, { headers }),
        ]);

        if (!vehiclesResponse.ok) {
          throw new Error("Could not load vehicles.");
        }

        if (!logsResponse.ok) {
          throw new Error("Could not load fuel logs.");
        }

        if (!consumptionResponse.ok) {
          throw new Error("Could not load consumption data.");
        }

        const vehiclesData = await vehiclesResponse.json();
        const logsData = await logsResponse.json();
        const consumptionData = await consumptionResponse.json();

        if (cancelled) return;

        setVehicles(
          Array.isArray(vehiclesData)
            ? vehiclesData
            : vehiclesData.results || []
        );

        setFuelLogs(
          Array.isArray(logsData)
            ? logsData
            : logsData.results || []
        );

        setConsumption(
          Array.isArray(consumptionData)
            ? consumptionData
            : consumptionData.results || []
        );
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading analytics."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  // Calculate the beginning of the selected reporting period.
  const startDate = currentDate
    ? getPeriodStart(period, currentDate)
    : null;

  // Filter fuel logs according to the selected period.
  const filteredLogs = fuelLogs.filter((log) => {
    if (period === "all") return true;
    if (!startDate) return false;

    const dateValue = log.log_date || log.date;

    if (!dateValue) return false;

    const logDate = new Date(dateValue);

    return (
      !Number.isNaN(logDate.getTime()) &&
      logDate >= startDate
    );
  });

  // Match consumption records to the filtered fuel logs.
  const filteredLogIds = new Set(
    filteredLogs.map((log) => log.id)
  );

  const filteredConsumption = consumption.filter((record) =>
    filteredLogIds.has(record.fuel_log_id)
  );

  // Total fuel recorded.
  const totalFuel = filteredLogs.reduce(
    (total, log) => total + Number(log.litres || 0),
    0
  );

  // Average consumption.
  const validConsumption = filteredConsumption.filter(
    (record) =>
      record.consumption !== null &&
      Number.isFinite(Number(record.consumption))
  );

  const averageConsumption =
    validConsumption.length > 0
      ? validConsumption.reduce(
          (total, record) =>
            total + Number(record.consumption),
          0
        ) / validConsumption.length
      : 0;

  // Count vehicles with high consumption.
  const highConsumptionCount = new Set(
    filteredConsumption
      .filter((record) => record.is_outlier)
      .map((record) => record.vehicle)
  ).size;

  // Calculate actual distance travelled using odometer differences.
  const totalDistance = filteredConsumption.reduce(
    (total, record) =>
      total + Number(record.distance_km || 0),
    0
  );

  // Count vehicles with fuel records.
  const vehiclesWithRecords = new Set(
    filteredLogs.map((log) => Number(log.vehicle))
  ).size;

  // Fuel usage by vehicle.
  const vehicleFuelUsage = vehicles
    .map((vehicle) => {
      const logs = filteredLogs.filter(
        (log) => Number(log.vehicle) === vehicle.id
      );

      const litres = logs.reduce(
        (total, log) => total + Number(log.litres || 0),
        0
      );

      return {
        id: vehicle.id,
        plate: vehicle.plate,
        litres,
        entries: logs.length,
      };
    })
    .filter((vehicle) => vehicle.entries > 0)
    .sort((a, b) => b.litres - a.litres);

  const maximumFuelUsage = Math.max(
    ...vehicleFuelUsage.map((vehicle) => vehicle.litres),
    1
  );

  // Average consumption by vehicle.
  const consumptionByVehicle = vehicles
    .map((vehicle) => {
      const records = filteredConsumption.filter(
        (record) => record.vehicle === vehicle.plate
      );

      const validRecords = records.filter(
        (record) =>
          record.consumption !== null &&
          Number.isFinite(Number(record.consumption))
      );

      const average =
        validRecords.length > 0
          ? validRecords.reduce(
              (total, record) =>
                total + Number(record.consumption),
              0
            ) / validRecords.length
          : 0;

      const hasOutlier = records.some(
        (record) => record.is_outlier
      );

      return {
        plate: vehicle.plate,
        average,
        hasOutlier,
        entries: validRecords.length,
      };
    })
    .filter((vehicle) => vehicle.entries > 0)
    .sort((a, b) => b.average - a.average);

  const maximumConsumption = Math.max(
    ...consumptionByVehicle.map(
      (vehicle) => vehicle.average
    ),
    1
  );

  const pageBackground = darkMode
    ? "bg-gray-950 text-white"
    : "bg-gray-50 text-gray-900";

  const cardBackground = darkMode
    ? "bg-gray-900 border-gray-800"
    : "bg-white border-gray-200";

  const mutedText = darkMode
    ? "text-gray-400"
    : "text-gray-500";

  if (loading || !currentDate) {
    return (
      <main className={`min-h-screen p-6 ${pageBackground}`}>
        <div className="mx-auto max-w-7xl">
          <p className={mutedText}>
            Loading analytics...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={`min-h-screen p-6 ${pageBackground}`}>
        <div className="mx-auto max-w-7xl">
          <h1 className="mb-3 text-2xl font-bold">
            Analytics
          </h1>

          <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
            {error}
          </div>

          <Link
            href="/dashboard"
            className="mt-5 inline-block text-blue-500 hover:underline"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={`min-h-screen p-4 md:p-8 ${pageBackground}`}>
      <div className="mx-auto max-w-7xl">

        {/* Page header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold">
              Analytics
            </h1>

            <p className={`mt-2 ${mutedText}`}>
              Detailed analysis of your fleet fuel consumption.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as Period)
              }
              className={`rounded-lg border p-3 ${
                darkMode
                  ? "border-gray-700 bg-gray-900 text-white"
                  : "border-gray-300 bg-white text-gray-900"
              }`}
            >
              {periodOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>

            <Link
              href="/dashboard"
              className="rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
            >
              ← Dashboard
            </Link>
          </div>
        </div>

        {/* Summary cards */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className={`rounded-xl border p-5 ${cardBackground}`}>
            <p className={mutedText}>Total Fuel</p>
            <h2 className="mt-2 text-3xl font-bold">
              {formatNumber(totalFuel)} L
            </h2>
          </div>

          <div className={`rounded-xl border p-5 ${cardBackground}`}>
            <p className={mutedText}>Fuel Log Entries</p>
            <h2 className="mt-2 text-3xl font-bold">
              {filteredLogs.length}
            </h2>
          </div>

          <div className={`rounded-xl border p-5 ${cardBackground}`}>
            <p className={mutedText}>Average Consumption</p>
            <h2 className="mt-2 text-3xl font-bold">
              {formatNumber(averageConsumption)}
              <span className="text-base font-normal">
                {" "}L/100 km
              </span>
            </h2>
          </div>

          <div className={`rounded-xl border p-5 ${cardBackground}`}>
            <p className={mutedText}>
              High Consumption Vehicles
            </p>
            <h2 className="mt-2 text-3xl font-bold text-red-500">
              {highConsumptionCount}
            </h2>
          </div>
        </section>

        {/* Fuel usage by vehicle */}
        <section className={`mb-8 rounded-xl border p-6 ${cardBackground}`}>
          <h2 className="mb-6 text-xl font-bold">
            Fuel Usage by Vehicle
          </h2>

          {vehicleFuelUsage.length === 0 ? (
            <p className={mutedText}>
              No fuel records for this period.
            </p>
          ) : (
            <div className="space-y-6">
              {vehicleFuelUsage.map((vehicle) => (
                <div key={vehicle.id}>
                  <div className="mb-2 flex justify-between gap-3">
                    <span className="font-medium">
                      {vehicle.plate}
                    </span>

                    <span className={mutedText}>
                      {formatNumber(vehicle.litres)} L
                    </span>
                  </div>

                  <div
                    className={`h-3 overflow-hidden rounded-full ${
                      darkMode ? "bg-gray-800" : "bg-gray-100"
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{
                        width: `${
                          (vehicle.litres / maximumFuelUsage) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <p className={`mt-1 text-xs ${mutedText}`}>
                    {vehicle.entries} fuel log entries
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Consumption analysis */}
        <section className={`mb-8 rounded-xl border p-6 ${cardBackground}`}>
          <h2 className="mb-2 text-xl font-bold">
            Consumption Analysis
          </h2>

          <p className={`mb-6 text-sm ${mutedText}`}>
            Average fuel consumption for each vehicle.
          </p>

          {consumptionByVehicle.length === 0 ? (
            <p className={mutedText}>
              No consumption data available for this period.
            </p>
          ) : (
            <div className="space-y-6">
              {consumptionByVehicle.map((vehicle) => (
                <div key={vehicle.plate}>
                  <div className="mb-2 flex flex-wrap justify-between gap-2">
                    <span className="font-medium">
                      {vehicle.plate}
                    </span>

                    <span className="flex items-center gap-2">
                      <span className="font-semibold">
                        {formatNumber(vehicle.average)} L/100 km
                      </span>

                      {vehicle.hasOutlier && (
                        <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                          High
                        </span>
                      )}
                    </span>
                  </div>

                  <div
                    className={`h-3 overflow-hidden rounded-full ${
                      darkMode ? "bg-gray-800" : "bg-gray-100"
                    }`}
                  >
                    <div
                      className={`h-full rounded-full ${
                        vehicle.hasOutlier
                          ? "bg-red-500"
                          : "bg-green-500"
                      }`}
                      style={{
                        width: `${
                          (vehicle.average / maximumConsumption) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Additional statistics */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">

          <div className={`rounded-xl border p-6 ${cardBackground}`}>
            <p className={mutedText}>
              Total Distance Travelled
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {formatNumber(totalDistance, 0)} km
            </h2>

            <p className={`mt-2 text-xs ${mutedText}`}>
              Calculated from consecutive odometer readings.
            </p>
          </div>

          <div className={`rounded-xl border p-6 ${cardBackground}`}>
            <p className={mutedText}>
              Vehicles with Fuel Records
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {vehiclesWithRecords}
            </h2>
          </div>
        </section>

        <p className={`mt-8 text-center text-sm ${mutedText}`}>
          Fleet Fuel Consumption Tracker · Analytics
        </p>

      </div>
    </main>
  );
}
