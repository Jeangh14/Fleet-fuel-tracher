
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

function FuelLogo({ size = 42 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M10 51h39l-5 6H5l5-6Z" fill="#0B1B49" />
      <path d="M14 47V13c0-4 3-7 7-7h18c4 0 7 3 7 7v34H14Z" fill="#2563EB" />
      <path d="M21 13h18v17H21V13Z" fill="white" />
      <path d="M46 17h5l5 7v18c0 3-2 5-5 5s-5-2-5-5V31" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
      <path d="M51 25h5M12 47h39" stroke="#0B1B49" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function FuelIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h16M16 7h2l3 4v7a2 2 0 0 1-4 0v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 6h5v5H8z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ChartIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M3 20h18M6 16v-5m6 5V5m6 11V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function TruckIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M3 6h11v12H3zM14 10h4l3 4v4h-7z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="7" cy="19" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18" cy="19" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ShieldIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const features = [
  {
    icon: FuelIcon,
    color: "bg-blue-100 text-blue-600",
    title: "Fuel Consumption Tracking",
    description: "Record fuel refills, odometer readings and dates. Review consumption in litres per 100 kilometres.",
    href: "/features/fuel-tracking",
  },
  {
    icon: ChartIcon,
    color: "bg-emerald-100 text-emerald-600",
    title: "Fleet Performance",
    description: "Compare vehicle mileage and fuel consumption to understand fleet performance.",
    href: "/features/efficiency",
  },
  {
    icon: TruckIcon,
    color: "bg-orange-100 text-orange-600",
    title: "Vehicle Management",
    description: "Keep vehicle information and fuel activity organized in one platform.",
    href: "/features/fleet-management",
  },
  {
    icon: ShieldIcon,
    color: "bg-violet-100 text-violet-600",
    title: "Better Control",
    description: "Maintain reliable records and identify unusual fuel consumption for investigation.",
    href: "/features/expenses",
  },
];

type Profile = {
  id: string;
  full_name: string | null;
  role: string;
};

type VehicleRow = {
  id: string | number;
  plate: string;
};

type DriverRow = {
  id: string | number;
  full_name: string;
  user_id: string | null;
};

type FuelLogRow = {
  id: string | number;
  vehicle_id: string | number;
  driver_id: string | number | null;
  litres: number | string;
  km: number | string;
  log_date: string;
  created_at: string;
};

type RecentRecord = {
  id: string;
  plate: string;
  driver: string;
  date: string;
  litres: number;
};

type TrendRow = {
  label: string;
  value: number;
};

function formatNumber(value: number, digits = 1) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
  }).format(value);
}

export default function HomePage() {
  const [dark, setDark] = useState(false);

  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState<string | null>(null);

  const [totalFuel, setTotalFuel] = useState(0);
  const [averageConsumption, setAverageConsumption] = useState(0);
  const [totalVehicles, setTotalVehicles] = useState(0);

  const [recentRecords, setRecentRecords] = useState<RecentRecord[]>([]);
  const [trend, setTrend] = useState<TrendRow[]>([]);

  // THEME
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

  // HOMEPAGE DATA
  useEffect(() => {
    let active = true;

    async function loadHomepageData() {
      setAuthLoading(true);
      setDataLoading(true);
      setDataError("");

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        // A missing session is expected when a visitor is not signed in.
        if (
          userError &&
          userError.name !== "AuthSessionMissingError"
        ) {
          throw userError;
        }

        // HANDLE VISITORS WHO ARE NOT SIGNED IN
        if (!user) {
          if (!active) return;

          setUserName("");
          setUserRole(null);
          setTotalFuel(0);
          setAverageConsumption(0);
          setTotalVehicles(0);
          setRecentRecords([]);
          setTrend([]);
          setDataError("");

          return;
        }

        // LOAD USER PROFILE
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        const currentProfile = profile as Profile | null;
        const role = currentProfile?.role ?? null;

        if (!active) return;

        setUserRole(role);

        setUserName(
          currentProfile?.full_name?.trim() ||
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "Account"
        );

        // ONLY SUPPORTED ROLES CAN VIEW FLEET DATA
        if (role !== "fleet_manager" && role !== "driver") {
          setTotalFuel(0);
          setAverageConsumption(0);
          setTotalVehicles(0);
          setRecentRecords([]);
          setTrend([]);
          return;
        }

        // GET DRIVER ID WHEN USER IS A DRIVER
        let driverId: string | number | null = null;

        if (role === "driver") {
          const { data: driver, error: driverError } = await supabase
            .from("drivers")
            .select("id, full_name, user_id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (driverError) throw driverError;

          driverId = (driver as DriverRow | null)?.id ?? null;

          if (!driverId) {
            if (!active) return;

            setTotalFuel(0);
            setAverageConsumption(0);
            setTotalVehicles(0);
            setRecentRecords([]);
            setTrend([]);

            return;
          }
        }

        // LOAD FUEL LOGS, VEHICLES AND DRIVERS
        let logsQuery = supabase
          .from("fuel_logs")
          .select("id, vehicle_id, driver_id, litres, km, log_date, created_at")
          .order("log_date", { ascending: false });

        if (role === "driver" && driverId !== null) {
          logsQuery = logsQuery.eq("driver_id", driverId);
        }

        const [logsResult, vehiclesResult, driversResult] = await Promise.all([
          logsQuery,
          supabase.from("vehicles").select("id, plate"),
          supabase.from("drivers").select("id, full_name"),
        ]);

        if (logsResult.error) throw logsResult.error;
        if (vehiclesResult.error) throw vehiclesResult.error;
        if (driversResult.error) throw driversResult.error;

        const logs = (logsResult.data ?? []) as FuelLogRow[];
        const vehicles = (vehiclesResult.data ?? []) as VehicleRow[];

        const drivers = (driversResult.data ?? []) as Pick<
          DriverRow,
          "id" | "full_name"
        >[];

        const vehicleById = new Map(
          vehicles.map((vehicle) => [
            String(vehicle.id),
            vehicle.plate,
          ])
        );

        const driverById = new Map(
          drivers.map((driver) => [
            String(driver.id),
            driver.full_name,
          ])
        );

        // TOTAL FUEL
        const litresSum = logs.reduce(
          (sum, log) => sum + Number(log.litres || 0),
          0
        );

        // FUEL CONSUMPTION CALCULATION
        const logsByVehicle = new Map<string, FuelLogRow[]>();

        for (const log of logs) {
          const vehicleKey = String(log.vehicle_id);
          const vehicleLogs = logsByVehicle.get(vehicleKey) ?? [];

          vehicleLogs.push(log);
          logsByVehicle.set(vehicleKey, vehicleLogs);
        }

        const consumptionRows: {
          date: string;
          litres: number;
          distance: number;
          consumption: number;
        }[] = [];

        for (const vehicleLogs of logsByVehicle.values()) {
          const sortedLogs = [...vehicleLogs].sort(
            (a, b) => Number(a.km) - Number(b.km)
          );

          for (let i = 1; i < sortedLogs.length; i++) {
            const previous = sortedLogs[i - 1];
            const current = sortedLogs[i];

            const distance =
              Number(current.km) - Number(previous.km);

            const litres = Number(current.litres);

            if (
              distance > 0 &&
              litres > 0 &&
              Number.isFinite(distance) &&
              Number.isFinite(litres)
            ) {
              consumptionRows.push({
                date: current.log_date,
                litres,
                distance,
                consumption: (litres / distance) * 100,
              });
            }
          }
        }

        // WEIGHTED AVERAGE CONSUMPTION
        const totalDistance = consumptionRows.reduce(
          (sum, row) => sum + row.distance,
          0
        );

        const totalConsumptionLitres = consumptionRows.reduce(
          (sum, row) => sum + row.litres,
          0
        );

        const avg =
          totalDistance > 0
            ? (totalConsumptionLitres / totalDistance) * 100
            : 0;

        // VEHICLE COUNT
        const visibleVehicleIds = new Set(
          logs.map((log) => String(log.vehicle_id))
        );

        const vehicleCount =
          role === "fleet_manager"
            ? vehicles.length
            : visibleVehicleIds.size;

        // RECENT FUEL RECORDS
        const latest = logs.slice(0, 3).map((log) => ({
          id: String(log.id),
          plate:
            vehicleById.get(String(log.vehicle_id)) ?? "Vehicle",
          driver:
            log.driver_id == null
              ? "Driver not assigned"
              : driverById.get(String(log.driver_id)) ?? "Driver",
          date: new Date(
            log.log_date || log.created_at
          ).toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          }),
          litres: Number(log.litres || 0),
        }));

        // CONSUMPTION TREND
        const grouped = new Map<string, number[]>();

        for (const row of consumptionRows) {
          const date = new Date(row.date);

          if (Number.isNaN(date.getTime())) continue;

          const key = date.toISOString().slice(0, 10);
          const values = grouped.get(key) ?? [];

          values.push(row.consumption);
          grouped.set(key, values);
        }

        const trendRows: TrendRow[] = [...grouped.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-7)
          .map(([date, values]) => ({
            label: new Date(`${date}T00:00:00`).toLocaleDateString(
              "en-GB",
              {
                day: "2-digit",
                month: "short",
              }
            ),
            value:
              values.reduce((sum, value) => sum + value, 0) /
              values.length,
          }));

        if (!active) return;

        setTotalFuel(litresSum);
        setAverageConsumption(avg);
        setTotalVehicles(vehicleCount);
        setRecentRecords(latest);
        setTrend(trendRows);
      } catch (error) {
        console.error("Homepage Supabase data error:", error);

        if (active) {
          setDataError(
            "Live fleet data could not be loaded. Check your Supabase access policies."
          );
        }
      } finally {
        if (active) {
          setAuthLoading(false);
          setDataLoading(false);
        }
      }
    }

    void loadHomepageData();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void loadHomepageData();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const dashboardHref =
    userRole === "driver" ? "/driver/dashboard" : "/dashboard";

  const heading = dark ? "text-white" : "text-slate-950";
  const muted = dark ? "text-slate-300" : "text-slate-600";

  const panel = dark
    ? "border-slate-700 bg-[#111c2e] text-white"
    : "border-slate-200 bg-white text-slate-900";

  return (
    <main
      className={
        dark
          ? "min-h-screen bg-[#090f1d] font-sans text-white"
          : "min-h-screen bg-white font-sans text-slate-900"
      }
    >
      {/* NAVIGATION */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md ${
          dark
            ? "border-slate-800 bg-[#090f1d]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <FuelLogo size={40} />

            <span
              className={`whitespace-nowrap text-[18px] font-extrabold tracking-tight sm:text-[21px] ${heading}`}
            >
              Fleet Fuel <span className="text-blue-600">Tracker</span>
            </span>
          </Link>

          <nav
            className={`hidden items-center gap-7 text-[13px] font-semibold md:flex ${muted}`}
          >
            <a href="#home" className="text-blue-600">Home</a>
            <a href="#about" className="transition hover:text-blue-600">About</a>
            <a href="#features" className="transition hover:text-blue-600">Features</a>
            <a href="#contact" className="transition hover:text-blue-600">Contact</a>
          </nav>

          <div className="flex items-center gap-2">
            {!authLoading && userRole ? (
              <>
                <span
                  className={`hidden max-w-[150px] truncate text-xs font-semibold sm:block ${muted}`}
                >
                  {userName}
                </span>

                <Link
                  href={dashboardHref}
                  className="rounded-md bg-blue-600 px-4 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-blue-700 sm:px-5"
                >
                  Go to Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md border border-blue-500 px-3.5 py-2 text-[12px] font-bold text-blue-600 transition hover:bg-blue-50 sm:px-5"
                >
                  Sign In
                </Link>

                <Link
                  href="/login"
                  className="rounded-md bg-blue-600 px-4 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-blue-700 sm:px-5"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <section id="home" className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://s.hdnux.com/photos/01/27/75/75/23060328/3/rawImage.jpg')",
          }}
        />

        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 ${
            dark
              ? "bg-gradient-to-r from-[#090f1d]/80 via-[#090f1d]/35 to-[#090f1d]/10"
              : "bg-gradient-to-r from-white/65 via-white/20 to-transparent"
          }`}
        />

        <div className="mx-auto grid max-w-[1440px] items-center gap-6 px-5 py-8 sm:px-8 sm:py-10 md:grid-cols-[0.95fr_1.05fr] md:gap-5 lg:gap-8 lg:py-12">
          <div className="max-w-[560px] py-2">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-blue-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Smart Fleet Management
            </div>

            <h1
              className={`max-w-[540px] text-[clamp(2rem,4vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.035em] ${heading}`}
            >
              Take Control of Your{" "}
              <span className="text-blue-600">Fleet Fuel</span> Consumption.
            </h1>

            <p className={`mt-4 max-w-[440px] text-[14px] leading-[1.7] sm:text-[15px] ${muted}`}>
              Monitor fuel usage, manage vehicle records and understand fleet
              performance with one simple platform.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={authLoading || !userRole ? "/login" : dashboardHref}
                className="rounded-md bg-blue-600 px-5 py-3 text-[12px] font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Access Your Dashboard →
              </Link>

              <a
                href="#features"
                className={`rounded-md border px-5 py-3 text-[12px] font-bold transition hover:border-blue-500 ${
                  dark
                    ? "border-slate-500 bg-slate-900/70 text-white"
                    : "border-blue-400 bg-white/90 text-blue-700"
                }`}
              >
                Explore Features
              </a>
            </div>

            <div
              className={`mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium ${
                dark ? "text-slate-200" : "text-slate-800"
              }`}
            >
              <span><b className="mr-1.5 text-blue-600">●</b>Fuel record management</span>
              <span><b className="mr-1.5 text-blue-600">●</b>Vehicle monitoring</span>
              <span><b className="mr-1.5 text-blue-600">●</b>Consumption analysis</span>
            </div>
          </div>

          {/* DASHBOARD PREVIEW */}
          <div className={`rounded-xl border p-3 shadow-2xl sm:p-4 lg:p-5 ${panel}`}>
            <div
              className={`flex items-center justify-between border-b pb-3 ${
                dark ? "border-slate-700" : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  ▦
                </span>
                <h2 className="text-[13px] font-bold">Fleet Overview</h2>
              </div>

              <span
                className={`rounded-md border px-2.5 py-1.5 text-[10px] ${
                  dark ? "border-slate-600" : "border-slate-200"
                }`}
              >
                ▣ This Month⌄
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                {
                  label: "Total Fuel (L)",
                  value: `${dataLoading ? "…" : formatNumber(totalFuel)} L`,
                  note: "From recorded fuel logs",
                  icon: <FuelIcon className="h-4 w-4" />,
                  tone: "text-blue-600 bg-blue-50",
                },
                {
                  label: "Avg. Consumption",
                  value: `${dataLoading ? "…" : formatNumber(averageConsumption)} L/100km`,
                  note: "Calculated from odometer differences",
                  icon: <ChartIcon className="h-4 w-4" />,
                  tone: "text-emerald-600 bg-emerald-50",
                },
                {
                  label: "Total Vehicles",
                  value: dataLoading ? "…" : String(totalVehicles),
                  note: "Visible fleet vehicles",
                  icon: <TruckIcon className="h-4 w-4" />,
                  tone: "text-blue-600 bg-blue-50",
                },
                {
                  label: "Fuel Expenses",
                  value: "Not configured",
                  note: "Add a fuel price to calculate",
                  icon: <span className="text-base">$</span>,
                  tone: "text-orange-600 bg-orange-50",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`min-w-0 rounded-lg border p-2.5 ${
                    dark
                      ? "border-slate-700 bg-[#17243a]"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${item.tone}`}
                    >
                      {item.icon}
                    </span>
                    <span className={`truncate text-[9px] font-medium ${muted}`}>
                      {item.label}
                    </span>
                  </div>

                  <p className="mt-2 text-center text-[15px] font-extrabold tracking-tight sm:text-[16px]">
                    {item.value}
                  </p>

                  <p className="mt-1 truncate text-center text-[8px] text-slate-500">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-[1.35fr_0.9fr]">
              {/* CONSUMPTION TREND */}
              <div
                className={`rounded-lg border p-3 ${
                  dark ? "border-slate-700" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-bold">Fuel Consumption Trend</h3>
                  <span
                    className={`rounded border px-2 py-1 text-[9px] ${
                      dark ? "border-slate-600" : "border-slate-200"
                    }`}
                  >
                    L/100km⌄
                  </span>
                </div>

                <div className="relative mt-3 h-[145px]">
                  <div className={`absolute inset-0 flex flex-col justify-between text-[9px] ${muted}`}>
                    {[40, 30, 20, 10, 0].map((n) => (
                      <div key={n} className="flex items-center gap-2">
                        <span className="w-4">{n}</span>
                        <span
                          className={`h-px flex-1 border-t border-dashed ${
                            dark ? "border-slate-700" : "border-slate-200"
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  {trend.length > 0 ? (
                    <svg
                      viewBox="0 0 360 125"
                      preserveAspectRatio="none"
                      className="absolute bottom-0 left-6 h-[125px] w-[calc(100%-28px)] overflow-visible"
                    >
                      <defs>
                        <linearGradient id="fuelAreaLive" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#2563eb" stopOpacity=".18" />
                          <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {(() => {
                        const maxValue = Math.max(
                          ...trend.map((item) => item.value),
                          1
                        );

                        const points = trend
                          .map((item, index) => {
                            const x =
                              trend.length === 1
                                ? 180
                                : (index / (trend.length - 1)) * 360;

                            const y = 112 - (item.value / maxValue) * 100;

                            return `${x},${y}`;
                          })
                          .join(" ");

                        return (
                          <>
                            <polyline
                              points={points}
                              fill="none"
                              stroke="#2563eb"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />

                            {trend.map((item, index) => {
                              const x =
                                trend.length === 1
                                  ? 180
                                  : (index / (trend.length - 1)) * 360;

                              const y =
                                112 - (item.value / maxValue) * 100;

                              return (
                                <circle
                                  key={item.label}
                                  cx={x}
                                  cy={y}
                                  r="3"
                                  fill="#2563eb"
                                />
                              );
                            })}
                          </>
                        );
                      })()}
                    </svg>
                  ) : (
                    <div className={`absolute inset-0 flex items-center justify-center pl-6 text-[10px] ${muted}`}>
                      {dataLoading
                        ? "Loading live trend…"
                        : "No fuel trend data yet"}
                    </div>
                  )}
                </div>

                <div className={`ml-6 mt-1 flex justify-between text-[8px] ${muted}`}>
                  {trend.length ? (
                    trend.map((item) => (
                      <span key={item.label}>{item.label}</span>
                    ))
                  ) : (
                    <span>Dates will appear when logs are added</span>
                  )}
                </div>
              </div>

              {/* RECENT RECORDS */}
              <div
                className={`rounded-lg border p-3 ${
                  dark ? "border-slate-700" : "border-slate-200"
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[11px] font-bold">Recent Fuel Records</h3>
                  <Link
                    href="/dashboard/fuel-logs"
                    className="text-[9px] font-semibold text-blue-600"
                  >
                    View all
                  </Link>
                </div>

                {recentRecords.length ? (
                  recentRecords.map((record) => (
                    <div
                      key={record.id}
                      className={`flex items-center justify-between gap-2 border-b py-2.5 last:border-0 ${
                        dark ? "border-slate-700" : "border-slate-100"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            dark ? "bg-slate-800" : "bg-slate-100"
                          }`}
                        >
                          <TruckIcon className="h-3.5 w-3.5" />
                        </span>

                        <div className="min-w-0">
                          <p className="text-[9px] font-bold">{record.plate}</p>
                          <p className={`mt-0.5 truncate text-[8px] ${muted}`}>
                            {record.driver} · {record.date}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-[9px]">
                          {formatNumber(record.litres)} L
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className={`py-8 text-center text-[10px] ${muted}`}>
                    {dataLoading
                      ? "Loading recent records…"
                      : "No fuel records available."}
                  </p>
                )}

                {dataError && (
                  <p className="mt-2 text-[9px] text-red-600">
                    {dataError}
                  </p>
                )}

                <Link
                  href="/dashboard/fuel-logs"
                  className="mt-2 block rounded-md border border-blue-400 py-2 text-center text-[9px] font-bold text-blue-600 transition hover:bg-blue-50"
                >
                  Go to Fuel Records
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="relative z-10 mx-auto -mt-1 max-w-[1180px] px-5 sm:px-8">
        <div className={`grid gap-4 rounded-xl border px-5 py-5 shadow-lg sm:grid-cols-3 sm:px-7 ${panel}`}>
          {[
            {
              icon: <FuelIcon className="h-6 w-6" />,
              title: "Accurate Fuel Tracking",
              text: "Record and monitor every fuel refill with precision.",
            },
            {
              icon: <ChartIcon className="h-6 w-6" />,
              title: "Data-Driven Insights",
              text: "Understand consumption patterns and improve efficiency.",
            },
            {
              icon: <ShieldIcon className="h-6 w-6" />,
              title: "Reliable Fleet Management",
              text: "Keep your operations on track with organized records.",
            },
          ].map((item, index) => (
            <div
              key={item.title}
              className={`flex items-center gap-3 ${
                index ? "sm:border-l sm:pl-5" : ""
              } ${dark ? "sm:border-slate-700" : "sm:border-slate-200"}`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                {item.icon}
              </span>

              <div>
                <h3 className="text-[11px] font-bold">{item.title}</h3>
                <p className={`mt-1 text-[10px] leading-4 ${muted}`}>
                  {item.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="px-5 py-14 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600">
            About the platform
          </p>

          <h2 className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
            A clearer view of your fleet operations
          </h2>

          <p className={`mx-auto mt-3 max-w-2xl text-[14px] leading-7 ${muted}`}>
            Fleet Fuel Consumption Tracker helps organizations manage vehicle
            information, record fuel usage, monitor consumption and review
            fleet performance. It brings important operational records
            together to support informed fleet management decisions.
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section
        id="features"
        className={`border-y px-5 py-14 sm:px-8 ${
          dark
            ? "border-slate-800 bg-[#111c2e]"
            : "border-slate-100 bg-slate-50"
        }`}
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="mb-8 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600">
              Platform features
            </p>

            <h2 className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${heading}`}>
              Everything you need to manage your fleet
            </h2>

            <p className={`mt-2 text-[13px] ${muted}`}>
              Powerful tools to help you track, analyze and optimize your fleet
              operations.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <Link
                  key={feature.title}
                  href={feature.href}
                  className={`group flex gap-3 rounded-xl border p-4 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg ${panel}`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${feature.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>

                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold">
                      {feature.title}
                    </span>

                    <span className={`mt-2 block text-[10px] leading-[1.6] ${muted}`}>
                      {feature.description}
                    </span>

                    <span className="mt-3 block text-[10px] font-bold text-blue-600">
                      Learn more →
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="px-5 py-12 sm:px-8">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-blue-800 to-blue-600 px-7 py-9 text-center text-white shadow-lg sm:flex-row sm:px-10 sm:text-left">
          <div>
            <h2 className="text-2xl font-bold">Ready to manage your fleet?</h2>
            <p className="mt-2 text-[13px] leading-6 text-blue-100">
              Sign in to access your fleet dashboard and manage your vehicle
              and fuel records.
            </p>
          </div>

          <Link
            href={authLoading || !userRole ? "/login" : dashboardHref}
            className="shrink-0 rounded-lg bg-white px-6 py-3 text-[12px] font-bold text-blue-700 transition hover:bg-blue-50"
          >
            Access Dashboard →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        id="contact"
        className={
          dark
            ? "border-t border-slate-800 bg-[#070c16] px-5 py-7 sm:px-8"
            : "border-t border-slate-800 bg-slate-950 px-5 py-7 text-white sm:px-8"
        }
      >
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <Link href="/" className="flex items-center gap-2">
            <FuelLogo size={34} />
            <span className="text-[13px] font-bold text-white">
              Fleet Fuel <span className="text-blue-400">Tracker</span>
            </span>
          </Link>

          <p className="text-[11px] text-slate-400">
            © 2026 Fleet Fuel Consumption Tracker. All rights reserved.
          </p>

          <div className="flex gap-4 text-[11px] text-slate-300">
            <a href="#about" className="hover:text-white">About</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#home" className="hover:text-white">Home</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
