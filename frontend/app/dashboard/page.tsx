
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const API_BASE = "http://127.0.0.1:8000/api";

const browserDate = new Date();
const subscribeToNothing = () => () => {};
const getBrowserDate = () => browserDate;
const getServerDate = () => null;

type Period = "all" | "week" | "7" | "month" | "30";

type Vehicle = {
  id: number;
  plate: string;
};

type FuelLog = {
  id: number;
  vehicle: number | string | { id?: number; plate?: string };
  driver_name?: string | null;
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
  consumption: number | null;
  is_outlier: boolean;
};

function getVehiclePlate(
  vehicle: FuelLog["vehicle"],
  vehicles: Vehicle[]
) {
  if (typeof vehicle === "object" && vehicle !== null) {
    return vehicle.plate ?? "Unknown";
  }

  const match = vehicles.find(
    (item) => item.id === Number(vehicle)
  );

  return match?.plate ?? "Unknown";
}

function getLogDate(log: FuelLog) {
  return log.log_date ?? log.date ?? "";
}

function formatDate(value: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function startOfWeek(date: Date) {
  const result = startOfDay(date);
  const daysSinceMonday = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - daysSinceMonday);
  return result;
}

export default function DashboardPage() {
  const [dark, setDark] = useState(false);

  const currentDate = useSyncExternalStore(
    subscribeToNothing,
    getBrowserDate,
    getServerDate
  );

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [consumptionRecords, setConsumptionRecords] =
    useState<ConsumptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<Period>("all");

  useEffect(() => {
    const updateTheme = () => {
      setDark(
        document.documentElement.classList.contains("dark")
      );
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const {
          data: sessionData,
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        const token = sessionData.session?.access_token;

        if (!token) {
          throw new Error(
            "Please log in again to view dashboard data."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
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

        if (
          !vehiclesResponse.ok ||
          !logsResponse.ok ||
          !consumptionResponse.ok
        ) {
          throw new Error(
            "Could not load dashboard data. Please try again."
          );
        }

        const [vehicleData, logData, consumptionData] =
          await Promise.all([
            vehiclesResponse.json(),
            logsResponse.json(),
            consumptionResponse.json(),
          ]);

        if (!active) return;

        setVehicles(
          Array.isArray(vehicleData) ? vehicleData : []
        );

        setFuelLogs(
          Array.isArray(logData) ? logData : []
        );

        setConsumptionRecords(
          Array.isArray(consumptionData)
            ? consumptionData
            : []
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const card = dark
    ? "border border-slate-700 bg-slate-900 text-white"
    : "border border-slate-200 bg-white text-slate-900";

  const muted = dark
    ? "text-slate-400"
    : "text-slate-500";

  const referenceDate =
    currentDate ?? new Date(2000, 0, 1);

  const today = startOfDay(referenceDate);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const weekStart = startOfWeek(referenceDate);

  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(nextWeekStart.getDate() + 7);

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

  const monthStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    1
  );

  const nextMonthStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    1
  );

  const filteredLogs = fuelLogs.filter((log) => {
    const logDate = new Date(getLogDate(log));

    if (Number.isNaN(logDate.getTime())) return false;
    if (period === "all") return true;

    if (period === "week") {
      return logDate >= weekStart && logDate < nextWeekStart;
    }

    if (period === "7") {
      return logDate >= sevenDaysAgo && logDate < tomorrow;
    }

    if (period === "month") {
      return logDate >= monthStart && logDate < nextMonthStart;
    }

    return logDate >= thirtyDaysAgo && logDate < tomorrow;
  });

  const filteredLogIds = new Set(
    filteredLogs.map((log) => log.id)
  );

  const periodConsumption = consumptionRecords.filter(
    (record) =>
      filteredLogIds.has(record.fuel_log_id) &&
      record.consumption !== null &&
      Number.isFinite(Number(record.consumption))
  );

  const totalFuel = filteredLogs.reduce(
    (total, log) => total + Number(log.litres || 0),
    0
  );

  const averageConsumption =
    periodConsumption.length > 0
      ? periodConsumption.reduce(
          (total, record) =>
            total + Number(record.consumption),
          0
        ) / periodConsumption.length
      : null;

  const highConsumptionVehicles = new Set(
    periodConsumption
      .filter((record) => record.is_outlier)
      .map((record) => record.vehicle)
  ).size;

  const latestLogDate = filteredLogs.reduce<Date | null>(
    (latest, log) => {
      const date = new Date(getLogDate(log));

      if (Number.isNaN(date.getTime())) return latest;

      return latest === null || date > latest ? date : latest;
    },
    null
  );

  const chartEndDate =
    period === "all" && latestLogDate
      ? latestLogDate
      : referenceDate;

  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = startOfDay(chartEndDate);
    date.setDate(date.getDate() - (6 - index));

    const dayFuel = filteredLogs
      .filter((log) => {
        const logDate = new Date(getLogDate(log));

        return (
          !Number.isNaN(logDate.getTime()) &&
          startOfDay(logDate).getTime() === date.getTime()
        );
      })
      .reduce(
        (total, log) => total + Number(log.litres || 0),
        0
      );

    return {
      day: date.toLocaleDateString("en-US", {
        weekday: "short",
      }),
      dateLabel: date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      }),
      value: dayFuel,
    };
  });

  const maxWeeklyFuel = Math.max(
    ...weeklyData.map((item) => item.value),
    1
  );

  const recentLogs = [...filteredLogs]
    .sort(
      (a, b) =>
        new Date(getLogDate(b)).getTime() -
        new Date(getLogDate(a)).getTime()
    )
    .slice(0, 5);

  const periodLabel =
    period === "all"
      ? "All recorded fuel logs"
      : period === "week"
        ? "This week (Monday–Sunday)"
        : period === "7"
          ? "Last 7 days"
          : period === "month"
            ? "This month"
            : "Last 30 days";

  const quickLinks = [
    {
      title: "Vehicles",
      description: "Manage registered vehicles",
      href: "/dashboard/vehicles",
      icon: "🚚",
      light: "bg-blue-50 border-blue-200 text-blue-800",
      darkStyle: "bg-blue-950/40 border-blue-800 text-blue-200",
      iconStyle: "bg-blue-100 text-blue-700",
    },
    {
      title: "Fuel Logs",
      description: "Record and view fuel entries",
      href: "/dashboard/fuel-logs",
      icon: "⛽",
      light: "bg-emerald-50 border-emerald-200 text-emerald-800",
      darkStyle: "bg-emerald-950/40 border-emerald-800 text-emerald-200",
      iconStyle: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Drivers",
      description: "Manage fleet drivers",
      href: "/dashboard/drivers",
      icon: "👥",
      light: "bg-violet-50 border-violet-200 text-violet-800",
      darkStyle: "bg-violet-950/40 border-violet-800 text-violet-200",
      iconStyle: "bg-violet-100 text-violet-700",
    },
    {
      title: "Analytics",
      description: "Review fleet performance",
      href: "/dashboard/analytics",
      icon: "📈",
      light: "bg-amber-50 border-amber-200 text-amber-800",
      darkStyle: "bg-amber-950/40 border-amber-800 text-amber-200",
      iconStyle: "bg-amber-100 text-amber-700",
    },
  ];

  const summaryCards = [
    {
      title: "Total Vehicles",
      value: vehicles.length.toString(),
      icon: "🚚",
      note: "Registered vehicles",
      light: "bg-blue-50 border-blue-200",
      darkStyle: "bg-blue-950/40 border-blue-800",
      accent: "text-blue-600",
      iconBg: "bg-blue-100",
    },
    {
      title: "Fuel Consumed",
      value: `${totalFuel.toFixed(2)} L`,
      icon: "⛽",
      note: periodLabel,
      light: "bg-emerald-50 border-emerald-200",
      darkStyle: "bg-emerald-950/40 border-emerald-800",
      accent: "text-emerald-600",
      iconBg: "bg-emerald-100",
    },
    {
      title: "Average Consumption",
      value:
        averageConsumption === null
          ? "N/A"
          : `${averageConsumption.toFixed(2)} L/100 km`,
      icon: "📊",
      note: "Average per 100 km",
      light: "bg-violet-50 border-violet-200",
      darkStyle: "bg-violet-950/40 border-violet-800",
      accent: "text-violet-600",
      iconBg: "bg-violet-100",
    },
    {
      title: "High Consumption",
      value: highConsumptionVehicles.toString(),
      icon: "⚠️",
      note: "Vehicles needing attention",
      light: "bg-orange-50 border-orange-200",
      darkStyle: "bg-orange-950/40 border-orange-800",
      accent: "text-orange-600",
      iconBg: "bg-orange-100",
    },
  ];

  return (
    <main
      className={`min-h-screen p-5 transition-colors duration-300 md:p-8 ${
        dark
          ? "bg-slate-950 text-white"
          : "bg-[#f0f5ff] text-slate-900"
      }`}
    >
      <div className="mx-auto max-w-7xl">
        <header
          className={`mb-8 rounded-2xl border p-6 shadow-sm ${
            dark
              ? "border-slate-800 bg-slate-900"
              : "border-blue-100 bg-gradient-to-r from-white via-blue-50 to-indigo-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-wide text-blue-600">
                FLEET FUEL CONSUMPTION TRACKER
              </p>

              <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                Dashboard
              </h1>

              <p className={`mt-2 ${muted}`}>
                Overview of your fleet&apos;s fuel performance.
              </p>
            </div>

            <div className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200">
              👤 Fleet Manager
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            ⚠️ {error}
          </div>
        )}

        {loading || currentDate === null ? (
          <div className={`rounded-xl border p-8 text-center shadow-sm ${card}`}>
            Loading dashboard data...
          </div>
        ) : (
          <>
            <section
              className={`mb-6 rounded-2xl border p-5 shadow-sm ${
                dark
                  ? "border-blue-800 bg-slate-900"
                  : "border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl text-white">
                      📅
                    </span>
                    <h2 className="font-bold">Reporting Period</h2>
                  </div>

                  <p className={`mt-3 text-sm ${muted}`}>
                    Choose which fuel records to display.
                  </p>
                </div>

                <select
                  value={period}
                  onChange={(event) =>
                    setPeriod(event.target.value as Period)
                  }
                  className={`min-w-56 rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-blue-500 ${
                    dark
                      ? "border-slate-600 bg-slate-800 text-white"
                      : "border-blue-200 bg-white text-slate-900 shadow-sm"
                  }`}
                >
                  <option value="all">All Time</option>
                  <option value="week">
                    This Week (Monday–Sunday)
                  </option>
                  <option value="7">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="30">Last 30 Days</option>
                </select>
              </div>

              <p className={`mt-4 text-xs ${muted}`}>
                Currently displaying: {periodLabel}
              </p>
            </section>

            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {summaryCards.map((item) => (
                <div
                  key={item.title}
                  className={`rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg ${
                    dark
                      ? `${item.darkStyle} text-white`
                      : item.light
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className={`text-sm font-semibold ${
                      dark ? "text-slate-300" : "text-slate-600"
                    }`}>
                      {item.title}
                    </p>

                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${
                        dark ? "bg-slate-800" : item.iconBg
                      }`}
                    >
                      {item.icon}
                    </span>
                  </div>

                  <p className={`mt-5 break-words text-3xl font-bold ${
                    dark ? "text-white" : item.accent
                  }`}>
                    {item.value}
                  </p>

                  <p className={`mt-2 text-xs ${
                    dark ? "text-slate-400" : "text-slate-600"
                  }`}>
                    {item.note}
                  </p>
                </div>
              ))}
            </section>

            <section className="mt-9">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Manage your fleet
                </p>
                <h2 className="mt-1 text-2xl font-bold">
                  Quick Actions
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {quickLinks.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className={`group rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg ${
                      dark
                        ? item.darkStyle
                        : item.light
                    }`}
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl transition group-hover:scale-110 ${
                        dark ? "bg-slate-800" : item.iconStyle
                      }`}
                    >
                      {item.icon}
                    </span>

                    <h3 className="mt-4 text-lg font-bold">
                      {item.title}
                    </h3>

                    <p className={`mt-2 text-sm ${
                      dark ? "text-slate-400" : "text-slate-600"
                    }`}>
                      {item.description}
                    </p>

                    <p className="mt-4 text-sm font-semibold text-blue-600">
                      Open section →
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            <section
              className={`mt-9 rounded-2xl border p-6 shadow-sm ${
                dark
                  ? "border-slate-700 bg-slate-900"
                  : "border-indigo-100 bg-white"
              }`}
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Fuel Consumption by Day
                  </h2>

                  <p className={`mt-1 text-sm ${muted}`}>
                    Daily fuel recorded for the seven-day chart period.
                  </p>
                </div>

                <span className="rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-800">
                  📈 Fuel activity
                </span>
              </div>

              <div className="flex h-64 items-end justify-around gap-3 rounded-xl bg-slate-50 px-3 pt-4 dark:bg-slate-800/50">
                {weeklyData.map((item) => (
                  <div
                    key={item.day + item.dateLabel}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-blue-700 to-cyan-400 shadow-sm transition-all duration-500"
                      style={{
                        height: `${
                          item.value === 0
                            ? 0
                            : Math.max(
                                (item.value / maxWeeklyFuel) * 100,
                                3
                              )
                        }%`,
                      }}
                      title={`${item.dateLabel}: ${item.value.toFixed(2)} L`}
                    />

                    <span className={`text-xs font-medium ${muted}`}>
                      {item.day}
                    </span>
                  </div>
                ))}
              </div>

              <p className={`mt-4 text-center text-xs ${muted}`}>
                {weeklyData[0].dateLabel} – {weeklyData[6].dateLabel}
              </p>
            </section>

            <section
              className={`mt-9 overflow-hidden rounded-2xl border shadow-sm ${
                dark
                  ? "border-slate-700 bg-slate-900"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div
                className={`border-b p-6 ${
                  dark
                    ? "border-slate-700"
                    : "border-slate-100 bg-gradient-to-r from-white to-blue-50"
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Latest activity
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Recent Fuel Logs
                </h2>

                <p className={`mt-1 text-sm ${muted}`}>
                  Latest fuel entries for {periodLabel.toLowerCase()}.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead
                    className={
                      dark
                        ? "bg-slate-800 text-slate-200"
                        : "bg-blue-50 text-blue-900"
                    }
                  >
                    <tr>
                      <th className="px-6 py-4 font-semibold">Vehicle</th>
                      <th className="px-6 py-4 font-semibold">Driver</th>
                      <th className="px-6 py-4 font-semibold">Date</th>
                      <th className="px-6 py-4 font-semibold">Fuel (Litres)</th>
                      <th className="px-6 py-4 font-semibold">Kilometres</th>
                      <th className="px-6 py-4 font-semibold">Consumption</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className={`px-6 py-8 text-center ${muted}`}
                        >
                          No fuel records found for this period.
                        </td>
                      </tr>
                    ) : (
                      recentLogs.map((log, index) => {
                        const record = consumptionRecords.find(
                          (item) => item.fuel_log_id === log.id
                        );

                        return (
                          <tr
                            key={log.id}
                            className={`border-t transition-colors ${
                              dark
                                ? "border-slate-700 hover:bg-slate-800"
                                : "border-slate-100 hover:bg-blue-50/70"
                            } ${index % 2 === 1 && !dark ? "bg-slate-50/60" : ""}`}
                          >
                            <td className="px-6 py-4 font-semibold">
                              {getVehiclePlate(log.vehicle, vehicles)}
                            </td>

                            <td className={`px-6 py-4 ${muted}`}>
                              {log.driver_name || "Not assigned"}
                            </td>

                            <td className={`px-6 py-4 ${muted}`}>
                              {formatDate(getLogDate(log))}
                            </td>

                            <td className="px-6 py-4 font-medium">
                              {Number(log.litres).toFixed(2)} L
                            </td>

                            <td className="px-6 py-4">
                              {Number(log.km).toFixed(2)} KM
                            </td>

                            <td className="px-6 py-4">
                              {record?.consumption == null ? (
                                <span className={muted}>
                                  Not available
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                    record.is_outlier
                                      ? dark
                                        ? "bg-orange-950 text-orange-300"
                                        : "bg-orange-100 text-orange-800"
                                      : dark
                                        ? "bg-emerald-950 text-emerald-300"
                                        : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  {Number(record.consumption).toFixed(2)} L/100 km
                                  {record.is_outlier ? " ⚠" : ""}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <p className={`mt-8 text-center text-xs ${muted}`}>
          Fleet Fuel Consumption Tracker
        </p>
      </div>
    </main>
  );
}
