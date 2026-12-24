
import { useState } from "react";

const initialForm = {
  name: "",
  phone: "",
  propertyType: "",
  location: "",
  followUpDate: "",
  followUpTime: "",
  notes: "",
};

// Get today's date in local time (avoids UTC date issues).
function getLocalToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const errorClass = "mt-1 text-sm text-red-600";

export default function AddCustomer({ onSave, onCancel }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const today = getLocalToday();

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
    }));
  }

  function validateForm() {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Customer name is required.";
    }

    if (!form.phone.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      newErrors.phone =
        "Enter a valid 10-digit Indian mobile number.";
    }

    if (!form.propertyType) {
      newErrors.propertyType = "Please select a property type.";
    }

    if (!form.location.trim()) {
      newErrors.location = "Preferred location is required.";
    }

    if (!form.followUpDate) {
      newErrors.followUpDate = "Follow-up date is required.";
    } else if (form.followUpDate < today) {
      newErrors.followUpDate =
        "Follow-up cannot be scheduled on a previous date.";
    }

    if (!form.followUpTime) {
      newErrors.followUpTime = "Follow-up time is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const saved = await onSave?.({
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        notes: form.notes.trim(),
      });

      if (saved) {
        setForm(initialForm);
        setErrors({});
      }
    } catch (error) {
      console.error("Customer submission failed:", error);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Customer Name */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Customer name *
        </label>

        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Enter full name"
          className={inputClass}
          required
        />

        {errors.name && (
          <p className={errorClass}>{errors.name}</p>
        )}
      </div>

      {/* Phone Number */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Phone number *
        </label>

        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={form.phone}
          onChange={handleChange}
          placeholder="Enter 10-digit mobile number"
          className={inputClass}
          required
        />

        {errors.phone && (
          <p className={errorClass}>{errors.phone}</p>
        )}
      </div>

      {/* Property Type */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Property type *
        </label>

        <select
          name="propertyType"
          value={form.propertyType}
          onChange={handleChange}
          className={inputClass}
          required
        >
          <option value="" disabled>
            Select property type
          </option>

          <option value="Residential">Residential</option>
          <option value="Commercial">Commercial</option>
          <option value="Plot Freehold">Plot Freehold</option>
          <option value="Plot Authority">Plot Authority</option>
          <option value="Studio Apartment">Studio Apartment</option>
        </select>

        {errors.propertyType && (
          <p className={errorClass}>{errors.propertyType}</p>
        )}
      </div>

      {/* Preferred Location */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Preferred location *
        </label>

        <input
          name="location"
          value={form.location}
          onChange={handleChange}
          placeholder="Area or city"
          className={inputClass}
          required
        />

        {errors.location && (
          <p className={errorClass}>{errors.location}</p>
        )}
      </div>

      {/* Follow-up Date */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Follow-up date *
        </label>

        <input
          name="followUpDate"
          type="date"
          min={today}
          value={form.followUpDate}
          onChange={handleChange}
          className={inputClass}
          required
        />

        {errors.followUpDate && (
          <p className={errorClass}>{errors.followUpDate}</p>
        )}
      </div>

      {/* Follow-up Time */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Follow-up time *
        </label>

        <input
          name="followUpTime"
          type="time"
          value={form.followUpTime}
          onChange={handleChange}
          className={inputClass}
          required
        />

        {errors.followUpTime && (
          <p className={errorClass}>{errors.followUpTime}</p>
        )}
      </div>

      {/* Optional Notes */}
      <div>
        <label className="mb-1 block text-sm font-medium">
          Notes (Optional)
        </label>

        <textarea
          name="notes"
          value={form.notes}
          onChange={handleChange}
          placeholder="Budget, requirements, or other details"
          rows={3}
          className={inputClass}
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-blue-700 px-4 py-2 text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save customer"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
