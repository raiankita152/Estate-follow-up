
import { useState } from "react";

const initialForm = {
  name: "",
  phone: "",
  propertyType: "",
  location: "",
  followUpDate: "",
  notes: "",
};

export default function AddCustomer({ onSave, onCancel }) {
  const [form, setForm] = useState(initialForm);
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) {
      alert("Please enter the customer's name and phone number.");
      return;
    }

    try {
      setIsSaving(true);

      // Wait until the backend confirms that the customer was saved.
      const saved = await onSave?.(form);

      // Reset the form only after successful saving.
      if (saved) {
        setForm(initialForm);
      }
    } catch (error) {
      console.error("Customer submission failed:", error);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">
          Customer name *
        </label>

        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Enter full name"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Phone number *
        </label>

        <input
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          placeholder="Enter phone number"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Property type
        </label>

        <select
          name="propertyType"
          value={form.propertyType}
          onChange={handleChange}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        >
          <option value="">Select property type</option>
          <option value="Residential">Residential</option>
          <option value="Commercial">Commercial</option>
          <option value="Plot">Plot</option>
          <option value="Studio Apartment">Studio Apartment</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Preferred location
        </label>

        <input
          name="location"
          value={form.location}
          onChange={handleChange}
          placeholder="Area or city"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Follow-up date
        </label>

        <input
          name="followUpDate"
          type="date"
          value={form.followUpDate}
          onChange={handleChange}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Notes
        </label>

        <textarea
          name="notes"
          value={form.notes}
          onChange={handleChange}
          placeholder="Budget, requirements, or other details"
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-blue-700 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save customer"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="rounded-lg border border-slate-300 px-4 py-2 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
