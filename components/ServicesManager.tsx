"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type Variant = {
  id: string;
  name: string;
  price: number;
  duration_minutes: number | null;
};

type Service = {
  id: string;
  name: string;
  price: number | null;
  duration_minutes: number | null;
  category: string | null;
  includes_description: string | null;
  service_variants: Variant[];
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
  const t = useDictionary();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [category, setCategory] = useState("");
  const [includesDescription, setIncludesDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const [editingServiceId, setEditingServiceId] = useState<string | null>(
    null,
  );
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editIncludesDescription, setEditIncludesDescription] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const [bulkText, setBulkText] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedServiceRow[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Only one variant add/edit form open at a time, across all services —
  // matches the existing service edit-in-place convention above.
  const [addingVariantForServiceId, setAddingVariantForServiceId] = useState<
    string | null
  >(null);
  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState("");
  const [newVariantDuration, setNewVariantDuration] = useState("");
  const [variantLoading, setVariantLoading] = useState(false);

  const [editingVariantId, setEditingVariantId] = useState<string | null>(
    null,
  );
  const [editVariantName, setEditVariantName] = useState("");
  const [editVariantPrice, setEditVariantPrice] = useState("");
  const [editVariantDuration, setEditVariantDuration] = useState("");
  const [editVariantLoading, setEditVariantLoading] = useState(false);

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
          includes_description: includesDescription.trim() || null,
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
      setIncludesDescription("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.services.createError);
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
    setEditIncludesDescription(service.includes_description || "");
  }

  function cancelEdit() {
    setEditingServiceId(null);
    setEditName("");
    setEditPrice("");
    setEditDuration("");
    setEditCategory("");
    setEditIncludesDescription("");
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
          includes_description: editIncludesDescription.trim() || null,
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
      alert(t.services.updateError);
    } finally {
      setEditLoading(false);
    }
  }

  async function deleteService(serviceId: string) {
    const confirmed = confirm(t.services.confirmDelete);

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
      alert(t.services.deleteError);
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
      alert(t.services.importError);
    } finally {
      setBulkLoading(false);
    }
  }

  function startAddVariant(serviceId: string) {
    setAddingVariantForServiceId(serviceId);
    setNewVariantName("");
    setNewVariantPrice("");
    setNewVariantDuration("");
  }

  function cancelAddVariant() {
    setAddingVariantForServiceId(null);
  }

  async function addVariant(serviceId: string) {
    if (!newVariantName.trim() || !newVariantPrice.trim()) return;

    setVariantLoading(true);

    try {
      const res = await fetch(`/api/services/${serviceId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newVariantName.trim(),
          price: Number(newVariantPrice),
          duration_minutes: newVariantDuration.trim()
            ? Number(newVariantDuration)
            : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Create variant failed:", data);
        throw new Error(data.error || "Could not create variant");
      }

      setAddingVariantForServiceId(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.services.variantCreateError);
    } finally {
      setVariantLoading(false);
    }
  }

  function startEditVariant(variant: Variant) {
    setEditingVariantId(variant.id);
    setEditVariantName(variant.name);
    setEditVariantPrice(String(variant.price));
    setEditVariantDuration(
      variant.duration_minutes != null ? String(variant.duration_minutes) : "",
    );
  }

  function cancelEditVariant() {
    setEditingVariantId(null);
  }

  async function saveEditVariant(variantId: string) {
    if (!editVariantName.trim() || !editVariantPrice.trim()) return;

    setEditVariantLoading(true);

    try {
      const res = await fetch(`/api/services/variants/${variantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editVariantName.trim(),
          price: Number(editVariantPrice),
          duration_minutes: editVariantDuration.trim()
            ? Number(editVariantDuration)
            : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Update variant failed:", data);
        throw new Error(data.error || "Could not update variant");
      }

      setEditingVariantId(null);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.services.variantUpdateError);
    } finally {
      setEditVariantLoading(false);
    }
  }

  async function deleteVariant(variantId: string) {
    const confirmed = confirm(t.services.confirmDeleteVariant);

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/services/variants/${variantId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Delete variant failed:", data);
        throw new Error(data.error || "Could not delete variant");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.services.variantDeleteError);
    }
  }

  const validRowCount = parsedRows.filter((row) => row.valid).length;

  return (
    <div>
      <p className="text-sm text-gray-500">{t.services.description}</p>

      <form onSubmit={addService} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.services.namePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
        />

        <input
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          type="number"
          min="0"
          step="0.01"
          placeholder={t.services.pricePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={durationMinutes}
          onChange={(event) => setDurationMinutes(event.target.value)}
          type="number"
          min="0"
          step="5"
          placeholder={t.services.durationPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          placeholder={t.services.categoryPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
        />

        <input
          value={includesDescription}
          onChange={(event) => setIncludesDescription(event.target.value)}
          placeholder={t.services.includesDescriptionPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
        />

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400 sm:col-span-2"
        >
          {loading ? t.common.adding : t.services.addService}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {services.map((service) => {
          const isEditing = editingServiceId === service.id;
          const hasVariants = service.service_variants.length > 0;
          const isAddingVariant = addingVariantForServiceId === service.id;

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
                    placeholder={t.services.pricePlaceholder}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <input
                    value={editDuration}
                    onChange={(event) => setEditDuration(event.target.value)}
                    type="number"
                    min="0"
                    step="5"
                    placeholder={t.services.durationPlaceholder}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                  />

                  <input
                    value={editCategory}
                    onChange={(event) => setEditCategory(event.target.value)}
                    placeholder={t.services.categoryPlaceholder}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
                  />

                  <input
                    value={editIncludesDescription}
                    onChange={(event) =>
                      setEditIncludesDescription(event.target.value)
                    }
                    placeholder={t.services.includesDescriptionPlaceholder}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black sm:col-span-2"
                  />

                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(service.id)}
                      disabled={editLoading || !editName.trim()}
                      className="rounded-lg bg-black px-3 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {editLoading ? t.common.saving : t.common.save}
                    </button>

                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.cancel}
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
                      {hasVariants
                        ? t.services.priceVariesByZone
                        : [
                            service.price != null ? `€${service.price}` : null,
                            service.duration_minutes
                              ? `${service.duration_minutes} min`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || t.services.noPriceSet}
                    </p>
                    {service.includes_description && (
                      <p className="mt-1 text-xs text-gray-500">
                        {t.services.includesDescriptionLabel}:{" "}
                        {service.includes_description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(service)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.edit}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteService(service.id)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.delete}
                    </button>
                  </div>
                </div>
              )}

              {!isEditing && (
                <div className="mt-3 space-y-2 border-t border-gray-200 pt-3">
                  {service.service_variants.map((variant) => {
                    const isEditingVariant = editingVariantId === variant.id;

                    if (isEditingVariant) {
                      return (
                        <div
                          key={variant.id}
                          className="grid gap-2 rounded-lg bg-white p-2 sm:grid-cols-3"
                        >
                          <input
                            value={editVariantName}
                            onChange={(event) =>
                              setEditVariantName(event.target.value)
                            }
                            placeholder={t.services.variantNamePlaceholder}
                            className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black sm:col-span-3"
                          />

                          <input
                            value={editVariantPrice}
                            onChange={(event) =>
                              setEditVariantPrice(event.target.value)
                            }
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder={t.services.pricePlaceholder}
                            className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black"
                          />

                          <input
                            value={editVariantDuration}
                            onChange={(event) =>
                              setEditVariantDuration(event.target.value)
                            }
                            type="number"
                            min="0"
                            step="5"
                            placeholder={t.services.durationPlaceholder}
                            className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black"
                          />

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveEditVariant(variant.id)}
                              disabled={
                                editVariantLoading || !editVariantName.trim()
                              }
                              className="rounded-lg bg-black px-2 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
                            >
                              {editVariantLoading
                                ? t.common.saving
                                : t.common.save}
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditVariant}
                              className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium hover:bg-gray-100"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={variant.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"
                      >
                        <span className="text-sm">
                          <span className="font-medium">{variant.name}</span>
                          {": "}€{variant.price}
                          {variant.duration_minutes
                            ? ` (${variant.duration_minutes} min)`
                            : ""}
                        </span>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEditVariant(variant)}
                            className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium hover:bg-gray-100"
                          >
                            {t.common.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteVariant(variant.id)}
                            className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium hover:bg-gray-100"
                          >
                            {t.common.delete}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {isAddingVariant ? (
                    <div className="grid gap-2 rounded-lg bg-white p-2 sm:grid-cols-3">
                      <input
                        value={newVariantName}
                        onChange={(event) =>
                          setNewVariantName(event.target.value)
                        }
                        placeholder={t.services.variantNamePlaceholder}
                        className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black sm:col-span-3"
                      />

                      <input
                        value={newVariantPrice}
                        onChange={(event) =>
                          setNewVariantPrice(event.target.value)
                        }
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t.services.pricePlaceholder}
                        className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black"
                      />

                      <input
                        value={newVariantDuration}
                        onChange={(event) =>
                          setNewVariantDuration(event.target.value)
                        }
                        type="number"
                        min="0"
                        step="5"
                        placeholder={t.services.durationPlaceholder}
                        className="rounded-lg border border-gray-300 px-2 py-1 text-xs outline-none focus:border-black"
                      />

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => addVariant(service.id)}
                          disabled={
                            variantLoading ||
                            !newVariantName.trim() ||
                            !newVariantPrice.trim()
                          }
                          className="rounded-lg bg-black px-2 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
                        >
                          {variantLoading ? t.common.adding : t.common.add}
                        </button>
                        <button
                          type="button"
                          onClick={cancelAddVariant}
                          className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium hover:bg-gray-100"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startAddVariant(service.id)}
                      className="text-xs font-medium text-gray-600 hover:text-black"
                    >
                      {t.services.addVariant}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!services.length && (
          <p className="text-sm text-gray-500">{t.services.empty}</p>
        )}
      </div>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <h3 className="text-sm font-semibold">{t.services.bulkHeading}</h3>
        <p className="mt-1 text-xs text-gray-500">
          {t.services.bulkInstructions}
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
          {t.services.preview}
        </button>

        {parsedRows.length > 0 && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-gray-500">
              {t.services.rowsValid(validRowCount, parsedRows.length)}
            </p>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-50">
                  <tr>
                    <th className="px-3 py-2">{t.services.namePlaceholder}</th>
                    <th className="px-3 py-2">{t.services.pricePlaceholder}</th>
                    <th className="px-3 py-2">
                      {t.services.durationPlaceholder}
                    </th>
                    <th className="px-3 py-2">
                      {t.services.categoryPlaceholder}
                    </th>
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
                          <span className="text-red-600">
                            {t.services.missingName}
                          </span>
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
              {bulkLoading
                ? t.services.importing
                : t.services.importButton(validRowCount)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
