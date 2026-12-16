
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type Vehicle = {
  id: number;
  plate: string;
  created_at?: string;
};

const API_URL = "http://127.0.0.1:8000/api/vehicles/";

async function getAuthHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw new Error(
      "Unable to retrieve your login session. Please sign in again."
    );
  }

  if (!session?.access_token) {
    throw new Error("You are not logged in. Please sign in first.");
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [plate, setPlate] = useState("");
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [editPlate, setEditPlate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load vehicles when refreshing or after adding, editing or deleting.
  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(API_URL, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.detail || "Could not load vehicles from the server."
        );
      }

      const data = await response.json();
      setVehicles(Array.isArray(data) ? data : data.results ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load vehicles. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load initial vehicles without calling the refresh function inside the effect.
  useEffect(() => {
    let active = true;

    async function fetchInitialVehicles() {
      try {
        const headers = await getAuthHeaders();

        const response = await fetch(API_URL, {
          method: "GET",
          headers,
        });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(
            data?.detail || "Could not load vehicles from the server."
          );
        }

        const data = await response.json();

        if (active) {
          setVehicles(Array.isArray(data) ? data : data.results ?? []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load vehicles. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchInitialVehicles();

    return () => {
      active = false;
    };
  }, []);

  // Register a new vehicle.
  async function handleAddVehicle(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const cleanPlate = plate.trim().toUpperCase();

    if (!cleanPlate) {
      setError("Please enter a vehicle registration plate.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plate: cleanPlate }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          data?.plate?.[0] ||
            data?.detail ||
            "Unable to register this vehicle."
        );
      }

      setPlate("");
      setSuccess("Vehicle registered successfully!");

      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while adding the vehicle."
      );
    } finally {
      setSaving(false);
    }
  }

  // Open the edit form.
  function startEditing(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    setEditPlate(vehicle.plate);
    setError("");
    setSuccess("");
  }

  // Update an existing vehicle.
  async function handleEditVehicle(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!editingVehicle) return;

    const cleanPlate = editPlate.trim().toUpperCase();

    if (!cleanPlate) {
      setError("Please enter a vehicle registration plate.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}${editingVehicle.id}/`,
        {
          method: "PATCH",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ plate: cleanPlate }),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          data?.plate?.[0] ||
            data?.detail ||
            "Unable to update this vehicle."
        );
      }

      setEditingVehicle(null);
      setEditPlate("");
      setSuccess("Vehicle updated successfully!");

      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the vehicle."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete a vehicle after confirmation.
  async function handleDeleteVehicle(vehicle: Vehicle) {
    const confirmed = window.confirm(
      `Are you sure you want to delete vehicle ${vehicle.plate}?`
    );

    if (!confirmed) return;

    setDeletingId(vehicle.id);
    setError("");
    setSuccess("");

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}${vehicle.id}/`,
        {
          method: "DELETE",
          headers,
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          data?.detail || "Unable to delete this vehicle."
        );
      }

      setSuccess(`${vehicle.plate} deleted successfully.`);

      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while deleting the vehicle."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen p-5 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Fleet Management
            </p>

            <h1 className="mt-1 text-3xl font-bold">
              Vehicles
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Register and manage your fleet vehicles.
            </p>
          </div>

          <button
            type="button"
            onClick={loadVehicles}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </header>

        {/* Error Message */}
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        {/* Success Message */}
        {success && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
            {success}
          </p>
        )}

        {/* Register Vehicle */}
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold">
            Register a Vehicle
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter the vehicle registration plate.
          </p>

          <form
            onSubmit={handleAddVehicle}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={plate}
              onChange={(event) => setPlate(event.target.value)}
              placeholder="Example: RAB 123A"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Registering..." : "+ Add Vehicle"}
            </button>
          </form>
        </section>

        {/* Edit Vehicle */}
        {editingVehicle && (
          <section className="mb-8 rounded-xl border border-blue-200 bg-white p-6 shadow-sm dark:border-blue-900 dark:bg-slate-900">
            <h2 className="text-xl font-bold">
              Edit Vehicle
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Update the registration plate for vehicle #{editingVehicle.id}.
            </p>

            <form
              onSubmit={handleEditVehicle}
              className="mt-5 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={editPlate}
                onChange={(event) => setEditPlate(event.target.value)}
                placeholder="Enter registration plate"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => setEditingVehicle(null)}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </form>
          </section>
        )}

        {/* Registered Vehicles */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 p-6">
            <div>
              <h2 className="text-xl font-bold">
                Registered Vehicles
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Vehicles currently stored in your database.
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {vehicles.length} Vehicles
            </span>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              Loading vehicles...
            </p>
          ) : vehicles.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No vehicles found. Register your first vehicle above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Registration Plate</th>
                    <th className="px-6 py-4">Registration Date</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {vehicles.map((vehicle) => (
                    <tr
                      key={vehicle.id}
                      className="border-t border-slate-200 dark:border-slate-800"
                    >
                      <td className="px-6 py-4">
                        {vehicle.id}
                      </td>

                      <td className="px-6 py-4 font-semibold">
                        {vehicle.plate}
                      </td>

                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                        {vehicle.created_at
                          ? new Date(vehicle.created_at).toLocaleDateString()
                          : "Not available"}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(vehicle)}
                            className="rounded-md bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteVehicle(vehicle)}
                            disabled={deletingId === vehicle.id}
                            className="rounded-md bg-red-100 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-200 disabled:opacity-50 dark:bg-red-950 dark:text-red-300"
                          >
                            {deletingId === vehicle.id
                              ? "Deleting..."
                              : "Delete"}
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
