
"use client";

import { useEffect, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("fleet-theme-change", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("fleet-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  const savedTheme = localStorage.getItem("fleet-theme");

  // Dark Mode is the default unless the user chose Light Mode.
  return savedTheme !== "light";
}

function getServerSnapshot() {
  return true;
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function toggleTheme() {
    const nextDark = !dark;

    localStorage.setItem(
      "fleet-theme",
      nextDark ? "dark" : "light"
    );

    document.documentElement.classList.toggle("dark", nextDark);
    window.dispatchEvent(new Event("fleet-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="fixed bottom-6 right-6 z-[100] flex h-14 w-14 items-center justify-center rounded-full border border-slate-300 bg-white text-2xl text-black shadow-xl transition hover:scale-105 dark:border-slate-600 dark:bg-black dark:text-white"
    >
      {dark ? "☀️" : "🌙"}
    </button>
  );
}
