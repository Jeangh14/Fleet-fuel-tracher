
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "📊" },
  { name: "Vehicles", href: "/dashboard/vehicles", icon: "🚚" },
  { name: "Fuel Logs", href: "/dashboard/fuel-logs", icon: "⛽" },
  { name: "Analytics", href: "/dashboard/analytics", icon: "📈" },
  { name: "Drivers", href: "/dashboard/drivers", icon: "👥" },
  { name: "Settings", href: "/dashboard/settings", icon: "⚙️" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Unable to sign out. Please try again.");
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white md:flex">
      <aside className="w-full border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="mb-8">
          <Link
            href="/"
            className="block rounded-lg transition hover:opacity-80"
            aria-label="Go to Public Homepage"
          >
            <h2 className="text-xl font-bold text-blue-600">
              Fleet Fuel Tracker
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Fleet Management System
            </p>
          </Link>
        </div>

        <nav className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {navigation.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(item.href + "/"));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-8 w-full rounded-lg border border-red-200 px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
        >
          ↪ Sign Out
        </button>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
