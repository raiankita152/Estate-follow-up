import { useState } from "react";

const PROPERTY_TYPES = [
  "Residential",
  "Commercial",
  "Plot Freehold",
  "Plot Authority",
  "Studio Apartment",
];

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2";

export default function CustomerActions({ customer, onUpdate, onDelete }) {
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState({});
  const [isBusy, setIsBusy] = useState(false);

  function startEdit() {
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      propertyType: customer.propertyType || "",
      location: customer.location || "",
      notes: customer.notes || "",
    });
    setMode("edit");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsBusy(true);
    const saved = await onUpdate(customer, form);
    setIsBusy(false);
    if (saved) setMode("view");
  }

  async function handleDelete() {
    setIsBusy(true);
    const deleted = await onDelete(customer);
    // On success this component is closed, so only reset on failure.
    if (!deleted) setIsBusy(false);
  }

  if (mode === "edit") {
    return (
      <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <input name="name" value={form.name} onChange={handleChange} placeholder="Customer name" className={inputClass} required />
        <input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="10-digit mobile number" maxLength={10} className={inputClass} required />
        <select name="propertyType" value={form.propertyType} onChange={handleChange} className={inputClass} required>
          <option value="">Select property type</option>
          {PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        <input name="location" value={form.location} onChange={handleChange} placeholder="Area or city" className={inputClass} required />
        <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Notes" rows={3} className={inputClass} />
        <div className="flex gap-3">
          <button type="submit" disabled={isBusy} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {isBusy ? "Saving..." : "Save changes"}
          </button>
          <button type="button" disabled={isBusy} onClick={() => setMode("view")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (mode === "delete") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="text-sm font-medium text-slate-800">
          Delete {customer.name}? This cannot be undone.
        </p>
        <div className="mt-3 flex gap-3">
          <button type="button" disabled={isBusy} onClick={handleDelete} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {isBusy ? "Deleting..." : "Yes, delete"}
          </button>
          <button type="button" disabled={isBusy} onClick={() => setMode("view")} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={startEdit} className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
        Edit customer
      </button>
      <button type="button" onClick={() => setMode("delete")} className="rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600">
        Delete customer
      </button>
    </div>
  );
}