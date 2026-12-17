
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type Vehicle = {
  id: number;
  plate: string;
  created_at?: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

async function getAuthHeaders(): Promise<HeadersInit> {
  if (!API_URL) {
    throw new Error("API URL is not configured. Check your environment variables.");
  }

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw new Error("Unable to retrieve your login session.");
  if (!session?.access_token) throw new Error("Please sign in first.");

  return {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  };
}

async function readError(response: Response): Promise<string> {
  const data = await response.json().catch(() => null);

  if (data?.plate?.[0]) return data.plate[0];
  if (data?.detail) return data.detail;

  return `Request failed (${response.status}). Please try again.`;
}

async function fetchVehicles(): Promise<Vehicle[]> {
  const headers = await getAuthHeaders();

  const response = await fetch(`${API_URL}/vehicles/`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) throw new Error(await readError(response));

  const data = await response.json();
  return Array.isArray(data) ? data : data.results ?? [];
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

  // Load vehicles
  const loadVehicles = useCallback(async () => {
    try {
      setError("");
      const data = await fetchVehicles();
      setVehicles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load vehicles.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial loading
  useEffect(() => {
    let active = true;

    const initialLoad = async () => {
      try {
        const data = await fetchVehicles();

        if (active) {
          setVehicles(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load vehicles."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void initialLoad();

    return () => {
      active = false;
    };
  }, []);

  // Add vehicle
  async function handleAddVehicle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!plate.trim()) {
      setError("Please enter a vehicle plate number.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/vehicles/`, {
        method: "POST",
        headers,
        body: JSON.stringify({ plate: plate.trim().toUpperCase() }),
      });

      if (!response.ok) throw new Error(await readError(response));

      setPlate("");
      setSuccess("Vehicle added successfully.");
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add vehicle.");
    } finally {
      setSaving(false);
    }
  }

  // Start editing
  function startEditing(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    setEditPlate(vehicle.plate);
    setError("");
    setSuccess("");
  }

  // Update vehicle
  async function handleUpdateVehicle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!editingVehicle || !editPlate.trim()) {
      setError("Please enter a valid vehicle plate number.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/vehicles/${editingVehicle.id}/`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ plate: editPlate.trim().toUpperCase() }),
        }
      );

      if (!response.ok) throw new Error(await readError(response));

      setEditingVehicle(null);
      setEditPlate("");
      setSuccess("Vehicle updated successfully.");

      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update vehicle.");
    } finally {
      setSaving(false);
    }
  }

  // Delete vehicle
  async function handleDeleteVehicle(id: number) {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/vehicles/${id}/`, {
        method: "DELETE",
        headers,
      });

      if (!response.ok) throw new Error(await readError(response));

      setSuccess("Vehicle deleted successfully.");
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete vehicle.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Vehicles Management
          </h1>
          <p className="text-sm text-gray-500">
            Add, update, view and manage your fleet vehicles.
          </p>
        </div>

        <button
          type="button"
          onClick={loadVehicles}
          disabled={loading}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Add New Vehicle
        </h2>

        <form onSubmit={handleAddVehicle} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
            placeholder="Enter vehicle plate number"
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-900 outline-none focus:border-blue-500"
            disabled={saving}
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Add Vehicle"}
          </button>
        </form>
      </div>

      {editingVehicle && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Edit Vehicle
          </h2>

          <form onSubmit={handleUpdateVehicle} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={editPlate}
              onChange={(e) => setEditPlate(e.target.value)}
              placeholder="Vehicle plate number"
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 outline-none focus:border-blue-500"
              disabled={saving}
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green-600 px-6 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Updating..." : "Update"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingVehicle(null);
                setEditPlate("");
              }}
              disabled={saving}
              className="rounded-lg border border-gray-300 bg-white px-6 py-2 font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Registered Vehicles
          </h2>
          <p className="text-sm text-gray-500">
            Total vehicles: {vehicles.length}
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Loading vehicles...
          </div>
        ) : vehicles.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No vehicles found. Add your first vehicle above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-4 font-semibold">ID</th>
                  <th className="px-5 py-4 font-semibold">Plate Number</th>
                  <th className="px-5 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">{vehicle.id}</td>
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {vehicle.plate}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(vehicle)}
                          disabled={saving || deletingId !== null}
                          className="rounded-md bg-blue-100 px-3 py-1.5 font-medium text-blue-700 hover:bg-blue-200 disabled:opacity-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteVehicle(vehicle.id)}
                          disabled={deletingId !== null || saving}
                          className="rounded-md bg-red-100 px-3 py-1.5 font-medium text-red-700 hover:bg-red-200 disabled:opacity-50"
                        >
                          {deletingId === vehicle.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
