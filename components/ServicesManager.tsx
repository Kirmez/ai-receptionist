"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Service = {
  id: string;
  name: string;
  price: number | null;
  duration_minutes: number | null;
  category: string | null;
};

type ServicesManagerProps = {
  businessId: string;
  services: Service[];
};

type ParsedServiceRow = {
  name: string;
  price: number | null;
  duration_minutes: number | null;
  category: string | null;
  valid: boolean;
};

function parseServiceRows(text: string): ParsedServiceRow[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const delimiter = line.includes("\t") ? "\t" : ",";
      const [rawName, rawPrice, rawDuration, rawCategory] = line
        .split(delimiter)
        .map((part) => part.trim());

      const price = rawPrice
        ? parseFloat(rawPrice.replace(/[^\d.,-]/g, "").replace(",", "."))
        : null;
      const duration = rawDuration
        ? parseInt(rawDuration.replace(/[^\d]/g, ""), 10)
        : null;

      return {
        name: rawName || "",
        price: price !== null && !Number.isNaN(price) ? price : null,
        duration_minutes:
          duration !== null && !Number.isNaN(duration) ? duration : null,
        category: rawCategory || null,
        valid: Boolean(rawName),
      };
    });
}

export default function ServicesManager({
  businessId,
  services,
}: ServicesManagerProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);

  const [editingServiceId, setEditingServiceId] = useState<string | null>(
    null,
  );
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const [bulkText, setBulkText] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedServiceRow[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  async function addService(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) return;

    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          price: price.trim() ? Number(price) : null,
          duration_minutes: durationMinutes.trim()
            ? Number(durationMinutes)
            : null,
          category: category.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Create service failed:", data);
        throw new Error(data.error || "Could not create service");
      }

      setName("");
      setPrice("");
      setDurationMinutes("");
      setCategory("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not create service.");
    } finally {
      setLoading(false);
    }
  }

  function startEdit(service: Service) {
    setEditingServiceId(service.id);
    setEditName(service.name);
    setEditPrice(service.price != null ? String(service.price) : "");
    setEditDuration(
      service.duration_minutes != null ? String(service.duration_minutes) : "",
    );
    setEditCategory(service.category || "");
  }

  function cancelEdit() {
    setEditingServiceId(null);
    setEditName("");
    setEditPrice("");
    setEditDuration("");
    setEditCategory("");
  }

  async function saveEdit(serviceId: string) {
    if (!editName.trim()) return;

    setEditLoading(true);

    try {
      const res = await fetch(`/api/services/${serviceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          price: editPrice.trim() ? Number(editPrice) : null,
          duration_minutes: editDuration.trim() ? Number(editDuration) : null,
          category: editCategory.trim() || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Update service failed:", data);
        throw new Error(data.error || "Could not update service");
      }

      cancelEdit();
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not update service.");
    } finally {
      setEditLoading(false);
    }
  }

  async function deleteService(serviceId: string) {
    const confirmed = confirm("Delete this service?");

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/services/${serviceId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Delete service failed:", data);
        throw new Error(data.error || "Could not delete service");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not delete service.");
    }
  }

  function handlePreviewBulk() {
    setParsedRows(parseServiceRows(bulkText));
  }

  async function handleImport() {
    const validRows = parsedRows.filter((row) => row.valid);

    if (!validRows.length) return;

    setBulkLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/services/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: validRows.map((row) => ({
            name: row.name,
            price: row.price,
            duration_minutes: row.duration_minutes,
            category: row.category || undefined,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Bulk import failed:", data);
        throw new Error(data.error || "Could not import services");
      }

      setBulkText("");
      setParsedRows([]);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not import services.");
    } finally {
      setBulkLoading(false);
    }
  }

  const validRowCount = parsedRows.filter((row) => row.valid).length;

  return (
    <section className="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-bold">Services & pricing</h2>
      <p className="mt-1 text-sm text-gray-500">
        The AI receptionist quotes prices and durations from this list —
        keep it up to date instead of relying on FAQ text.
      </p>

      <form onSubmit={addService} className="mt-5 grid gap-3 sm:grid-cols-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Service name"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
        />

        <input
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          type="number"
          min="0"
          step="0.01"
          placeholder="Price (e.g. 200)"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={durationMinutes}
          onChange={(event) => setDurationMinutes(event.target.value)}
          type="number"
          min="0"
          step="5"
          placeholder="Duration (minutes)"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          placeholder="Category (optional)"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
        />

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400 sm:col-span-2"
        >
          {loading ? "Adding..." : "Add service"}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {services.map((service) => {
          const isEditing = editingServiceId === service.id;

          return (
            <div
              key={service.id}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4"
            >
              {isEditing ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
                  />

                  <input
                    value={editPrice}
                    onChange={(event) => setEditPrice(event.target.value)}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Price"
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <input
                    value={editDuration}
                    onChange={(event) => setEditDuration(event.target.value)}
                    type="number"
                    min="0"
                    step="5"
                    placeholder="Duration (minutes)"
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <input
                    value={editCategory}
                    onChange={(event) => setEditCategory(event.target.value)}
                    placeholder="Category"
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
                  />

                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(service.id)}
                      disabled={editLoading || !editName.trim()}
                      className="rounded-lg bg-black px-3 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {editLoading ? "Saving..." : "Save"}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {service.name}
                      {service.category && (
                        <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {service.category}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-gray-700">
                      {[
                        service.price != null ? `€${service.price}` : null,
                        service.duration_minutes
                          ? `${service.duration_minutes} min`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "No price/duration set"}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(service)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteService(service.id)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {!services.length && (
          <p className="text-sm text-gray-500">No services yet.</p>
        )}
      </div>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <h3 className="text-sm font-semibold">Bulk import</h3>
        <p className="mt-1 text-xs text-gray-500">
          Paste one service per line: Name, Price, Duration (minutes)[,
          Category]. Comma or tab separated.
        </p>

        <textarea
          value={bulkText}
          onChange={(event) => {
            setBulkText(event.target.value);
            setParsedRows([]);
          }}
          rows={5}
          placeholder={"Botox, 200, 30\nFiller, 350, 45, Injectables"}
          className="mt-3 w-full rounded-xl border border-gray-300 px-3 py-2 font-mono text-sm outline-none focus:border-black"
        />

        <button
          type="button"
          onClick={handlePreviewBulk}
          disabled={!bulkText.trim()}
          className="mt-3 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400"
        >
          Preview
        </button>

        {parsedRows.length > 0 && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-gray-500">
              {validRowCount} of {parsedRows.length} row
              {parsedRows.length === 1 ? "" : "s"} look valid.
            </p>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-50">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Price</th>
                    <th className="px-3 py-2">Duration</th>
                    <th className="px-3 py-2">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((row, index) => (
                    <tr
                      key={index}
                      className={row.valid ? "" : "bg-red-50"}
                    >
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.name || (
                          <span className="text-red-600">missing name</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.price != null ? `€${row.price}` : "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.duration_minutes != null
                          ? `${row.duration_minutes} min`
                          : "-"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {row.category || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={handleImport}
              disabled={bulkLoading || !validRowCount}
              className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {bulkLoading ? "Importing..." : `Import ${validRowCount} service${validRowCount === 1 ? "" : "s"}`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
