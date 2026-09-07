"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type DiscountType = "percentage" | "fixed_amount";

type Promotion = {
  id: string;
  service_id: string | null;
  name: string;
  discount_type: DiscountType;
  discount_value: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  services: { name: string } | null;
};

type ServiceOption = {
  id: string;
  name: string;
};

type PromotionsManagerProps = {
  businessId: string;
  services: ServiceOption[];
  promotions: Promotion[];
};

type Status = "active" | "upcoming" | "expired" | "inactive";

function getStatus(promo: Promotion, todayIso: string): Status {
  if (!promo.is_active) return "inactive";
  if (todayIso < promo.starts_at) return "upcoming";
  if (todayIso > promo.ends_at) return "expired";
  return "active";
}

function statusBadgeClass(status: Status): string {
  switch (status) {
    case "active":
      return "bg-green-50 text-green-700";
    case "upcoming":
      return "bg-blue-50 text-blue-700";
    case "expired":
      return "bg-gray-100 text-gray-500";
    case "inactive":
      return "bg-gray-100 text-gray-400";
  }
}

function formatDiscount(promo: Promotion): string {
  return promo.discount_type === "percentage"
    ? `${promo.discount_value}%`
    : `€${promo.discount_value}`;
}

const inputClasses =
  "rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black";

type FormState = {
  service_id: string;
  name: string;
  discount_type: DiscountType;
  discount_value: string;
  starts_at: string;
  ends_at: string;
};

const emptyForm: FormState = {
  service_id: "",
  name: "",
  discount_type: "percentage",
  discount_value: "",
  starts_at: "",
  ends_at: "",
};

export default function PromotionsManager({
  businessId,
  services,
  promotions,
}: PromotionsManagerProps) {
  const router = useRouter();
  const t = useDictionary();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const [togglingId, setTogglingId] = useState<string | null>(null);

  function updateForm<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function addPromotion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.name.trim() || !form.discount_value.trim() || !form.starts_at || !form.ends_at) {
      return;
    }
    if (form.ends_at < form.starts_at) {
      setError(t.promotions.invalidDateRangeError);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/promotions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: form.service_id || null,
          name: form.name.trim(),
          discount_type: form.discount_type,
          discount_value: Number(form.discount_value),
          starts_at: form.starts_at,
          ends_at: form.ends_at,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Create promotion failed:", data);
        throw new Error(data.error || "Could not create promotion");
      }

      setForm(emptyForm);
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(t.promotions.createError);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(promo: Promotion) {
    setEditingId(promo.id);
    setEditError("");
    setEditForm({
      service_id: promo.service_id || "",
      name: promo.name,
      discount_type: promo.discount_type,
      discount_value: String(promo.discount_value),
      starts_at: promo.starts_at,
      ends_at: promo.ends_at,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError("");
  }

  async function saveEdit(promo: Promotion) {
    setEditError("");

    if (!editForm.name.trim() || !editForm.discount_value.trim()) return;
    if (editForm.ends_at < editForm.starts_at) {
      setEditError(t.promotions.invalidDateRangeError);
      return;
    }

    setEditLoading(true);

    try {
      const res = await fetch(`/api/promotions/${promo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name.trim(),
          discount_type: editForm.discount_type,
          discount_value: Number(editForm.discount_value),
          starts_at: editForm.starts_at,
          ends_at: editForm.ends_at,
          is_active: promo.is_active,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Update promotion failed:", data);
        throw new Error(data.error || "Could not update promotion");
      }

      setEditingId(null);
      router.refresh();
    } catch (err) {
      console.error(err);
      setEditError(t.promotions.updateError);
    } finally {
      setEditLoading(false);
    }
  }

  async function toggleActive(promo: Promotion) {
    if (promo.is_active) {
      const confirmed = confirm(t.promotions.confirmDeactivate);
      if (!confirmed) return;
    }

    setTogglingId(promo.id);

    try {
      const res = await fetch(`/api/promotions/${promo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: promo.name,
          discount_type: promo.discount_type,
          discount_value: promo.discount_value,
          starts_at: promo.starts_at,
          ends_at: promo.ends_at,
          is_active: !promo.is_active,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Toggle promotion failed:", data);
        throw new Error(data.error || "Could not update promotion");
      }

      router.refresh();
    } catch (err) {
      console.error(err);
      alert(t.promotions.updateError);
    } finally {
      setTogglingId(null);
    }
  }

  const statusLabel: Record<Status, string> = {
    active: t.promotions.statusActive,
    upcoming: t.promotions.statusUpcoming,
    expired: t.promotions.statusExpired,
    inactive: t.promotions.statusInactive,
  };

  return (
    <div>
      <p className="text-sm text-gray-500">{t.promotions.description}</p>

      <form onSubmit={addPromotion} className="mt-4 grid gap-3 sm:grid-cols-2">
        <select
          value={form.service_id}
          onChange={(event) => updateForm("service_id", event.target.value)}
          className={`${inputClasses} sm:col-span-2`}
        >
          <option value="">{t.promotions.allServicesOption}</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>

        <input
          value={form.name}
          onChange={(event) => updateForm("name", event.target.value)}
          placeholder={t.promotions.namePlaceholder}
          className={`${inputClasses} sm:col-span-2`}
        />

        <select
          value={form.discount_type}
          onChange={(event) =>
            updateForm("discount_type", event.target.value as DiscountType)
          }
          className={inputClasses}
        >
          <option value="percentage">{t.promotions.discountTypePercentage}</option>
          <option value="fixed_amount">{t.promotions.discountTypeFixed}</option>
        </select>

        <input
          value={form.discount_value}
          onChange={(event) => updateForm("discount_value", event.target.value)}
          type="number"
          min="0"
          step="0.01"
          placeholder={t.promotions.discountValuePlaceholder}
          className={inputClasses}
        />

        <label className="grid gap-1 text-xs text-gray-500">
          {t.promotions.startsAtLabel}
          <input
            value={form.starts_at}
            onChange={(event) => updateForm("starts_at", event.target.value)}
            type="date"
            className={inputClasses}
          />
        </label>

        <label className="grid gap-1 text-xs text-gray-500">
          {t.promotions.endsAtLabel}
          <input
            value={form.ends_at}
            onChange={(event) => updateForm("ends_at", event.target.value)}
            type="date"
            className={inputClasses}
          />
        </label>

        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}

        <button
          type="submit"
          disabled={
            loading ||
            !form.name.trim() ||
            !form.discount_value.trim() ||
            !form.starts_at ||
            !form.ends_at
          }
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400 sm:col-span-2"
        >
          {loading ? t.common.adding : t.promotions.addPromotion}
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {promotions.map((promo) => {
          const isEditing = editingId === promo.id;
          const status = getStatus(promo, todayIso);

          return (
            <div
              key={promo.id}
              className="rounded-xl border border-gray-200 bg-gray-50 p-4"
            >
              {isEditing ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm((f) => ({ ...f, name: event.target.value }))
                    }
                    className={`${inputClasses} bg-white sm:col-span-2`}
                  />

                  <select
                    value={editForm.discount_type}
                    onChange={(event) =>
                      setEditForm((f) => ({
                        ...f,
                        discount_type: event.target.value as DiscountType,
                      }))
                    }
                    className={`${inputClasses} bg-white`}
                  >
                    <option value="percentage">
                      {t.promotions.discountTypePercentage}
                    </option>
                    <option value="fixed_amount">
                      {t.promotions.discountTypeFixed}
                    </option>
                  </select>

                  <input
                    value={editForm.discount_value}
                    onChange={(event) =>
                      setEditForm((f) => ({
                        ...f,
                        discount_value: event.target.value,
                      }))
                    }
                    type="number"
                    min="0"
                    step="0.01"
                    className={`${inputClasses} bg-white`}
                  />

                  <label className="grid gap-1 text-xs text-gray-500">
                    {t.promotions.startsAtLabel}
                    <input
                      value={editForm.starts_at}
                      onChange={(event) =>
                        setEditForm((f) => ({
                          ...f,
                          starts_at: event.target.value,
                        }))
                      }
                      type="date"
                      className={`${inputClasses} bg-white`}
                    />
                  </label>

                  <label className="grid gap-1 text-xs text-gray-500">
                    {t.promotions.endsAtLabel}
                    <input
                      value={editForm.ends_at}
                      onChange={(event) =>
                        setEditForm((f) => ({ ...f, ends_at: event.target.value }))
                      }
                      type="date"
                      className={`${inputClasses} bg-white`}
                    />
                  </label>

                  {editError && (
                    <p className="text-sm text-red-600 sm:col-span-2">{editError}</p>
                  )}

                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(promo)}
                      disabled={editLoading || !editForm.name.trim()}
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
                      {promo.name}
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${statusBadgeClass(status)}`}
                      >
                        {statusLabel[status]}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-gray-700">
                      {promo.services?.name || t.promotions.allServicesOption} ·{" "}
                      {formatDiscount(promo)} · {promo.starts_at} →{" "}
                      {promo.ends_at}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(promo)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
                    >
                      {t.common.edit}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleActive(promo)}
                      disabled={togglingId === promo.id}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400"
                    >
                      {promo.is_active
                        ? t.promotions.deactivate
                        : t.promotions.activate}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {!promotions.length && (
          <p className="text-sm text-gray-500">{t.promotions.empty}</p>
        )}
      </div>
    </div>
  );
}
