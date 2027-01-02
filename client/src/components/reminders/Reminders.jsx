
import { useState } from "react";
import {
  CheckCircle,
  CalendarDays,
  Clock,
  Pencil,
  Check,
} from "lucide-react";

import CustomerCard from "../customers/CustomerCard";
import EmptyMessage from "../common/EmptyMessage";
import { formatDate, getTodayDate } from "../../utils/date";

function ReminderItem({ customer, onReschedule, onComplete }) {
  const [isEditing, setIsEditing] = useState(false);

  const [followUpDate, setFollowUpDate] = useState(
    customer.followUpDate || ""
  );

  const [followUpTime, setFollowUpTime] = useState(
    customer.followUpTime || ""
  );

  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [showCompleteConfirmation, setShowCompleteConfirmation] =
    useState(false);

  // Save rescheduled follow-up
  async function handleSave() {
    setValidationError("");

    const today = getTodayDate();

    if (!followUpDate) {
      setValidationError("Please select a follow-up date.");
      return;
    }

    if (followUpDate < today) {
      setValidationError(
        "Past dates are not allowed. Please select today or a future date."
      );
      return;
    }

    if (!followUpTime) {
      setValidationError("Please select a follow-up time.");
      return;
    }

    try {
      setIsSaving(true);

      const saved = await onReschedule(
        customer,
        followUpDate,
        followUpTime
      );

      if (saved) {
        setIsEditing(false);
        setValidationError("");
      }
    } finally {
      setIsSaving(false);
    }
  }

  // Complete follow-up
  async function handleComplete() {
    try {
      setIsSaving(true);

      const completed = await onComplete(customer);

      if (completed) {
        setShowCompleteConfirmation(false);
      }
    } finally {
      setIsSaving(false);
    }
  }

  // Open edit form
  function handleEdit() {
    setFollowUpDate(customer.followUpDate || "");
    setFollowUpTime(customer.followUpTime || "");
    setValidationError("");
    setIsEditing(true);
  }

  // Cancel editing
  function handleCancelEdit() {
    setFollowUpDate(customer.followUpDate || "");
    setFollowUpTime(customer.followUpTime || "");
    setValidationError("");
    setIsEditing(false);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

      {/* Customer information */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold text-slate-900">
            {customer.name}
          </h4>

          <p className="mt-1 text-sm text-slate-500">
            {customer.phone}
          </p>
        </div>

        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          Pending
        </span>
      </div>

      {/* Follow-up details */}
      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <CalendarDays size={16} />
          {formatDate(customer.followUpDate)}
        </p>

        <p className="flex items-center gap-2">
          <Clock size={16} />
          {customer.followUpTime || "Time not specified"}
        </p>

        {customer.location && (
          <p>{customer.location}</p>
        )}
      </div>

      {/* Edit follow-up form */}
      {isEditing && (
        <div className="mt-4 space-y-3 rounded-lg bg-slate-50 p-3">

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              New follow-up date
            </label>

            <input
              type="date"
              value={followUpDate}
              min={getTodayDate()}
              onChange={(event) => {
                setFollowUpDate(event.target.value);
                setValidationError("");
              }}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Follow-up time
            </label>

            <input
              type="time"
              value={followUpTime}
              onChange={(event) => {
                setFollowUpTime(event.target.value);
                setValidationError("");
              }}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          {/* Inline validation message */}
          {validationError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {validationError}
            </p>
          )}

          {/* Save and cancel buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>

            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={isSaving}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Inline completion confirmation */}
      {showCompleteConfirmation && !isEditing && (
        <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3">

          <p className="text-sm font-medium text-slate-800">
            Mark {customer.name}'s follow-up as completed?
          </p>

          <p className="mt-1 text-xs text-slate-500">
            This will move the follow-up to Completed calls.
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleComplete}
              disabled={isSaving}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {isSaving ? "Completing..." : "Yes, complete"}
            </button>

            <button
              type="button"
              onClick={() => setShowCompleteConfirmation(false)}
              disabled={isSaving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Edit and complete buttons */}
      {!isEditing && !showCompleteConfirmation && (
        <div className="mt-4 grid grid-cols-2 gap-2">

          <button
            type="button"
            onClick={handleEdit}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
          >
            <Pencil size={15} />
            Edit
          </button>

          <button
            type="button"
            onClick={() => setShowCompleteConfirmation(true)}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Check size={16} />
            Complete
          </button>

        </div>
      )}

    </div>
  );
}
// Schedule the next call for a completed customer
function NextFollowUp({ customer, onReschedule }) {
  const [isOpen, setIsOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    const saved = await onReschedule(customer, date, time);
    // On success the customer leaves the completed list.
    if (!saved) setIsSaving(false);
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mt-3 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
      >
        Schedule next follow-up
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-2">
      <input
        type="date"
        value={date}
        min={getTodayDate()}
        onChange={(event) => setDate(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
        required
      />
      <input
        type="time"
        value={time}
        onChange={(event) => setTime(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
        required
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="flex-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save follow-up"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setIsOpen(false)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// Reminder section
function ReminderSection({
  title,
  customers,
  onReschedule,
  onComplete,
}) {
  return (
    <section>
      <h3 className="mb-3 text-lg font-semibold text-slate-900">
        {title} ({customers.length})
      </h3>

      {customers.length === 0 ? (
        <EmptyMessage message="No follow-ups in this section." />
      ) : (
        <div className="space-y-3">
          {customers.map((customer) => (
            <ReminderItem
              key={customer.id || customer._id}
              customer={customer}
              onReschedule={onReschedule}
              onComplete={onComplete}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// Main Reminders component
export default function Reminders({
  todayCustomers = [],
  overdueCustomers = [],
  upcomingCustomers = [],
  completedCustomers = [],
  isLoading,
  onReschedule,
  onComplete,
}) {
  if (isLoading) {
    return (
      <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
        Loading reminders...
      </p>
    );
  }

  return (
    <div className="space-y-6">

      {/* Overdue calls */}
      <ReminderSection
        title="Overdue calls"
        customers={overdueCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

      {/* Today's calls */}
      <ReminderSection
        title="Today's calls"
        customers={todayCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

      {/* Upcoming calls */}
      <ReminderSection
        title="Upcoming calls"
        customers={upcomingCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

      {/* Completed calls */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-green-700">
          <CheckCircle size={20} />
          Completed calls ({completedCustomers.length})
        </h3>

        {completedCustomers.length === 0 ? (
          <EmptyMessage message="No completed follow-ups yet." />
        ) : (
          <div className="space-y-3">
            {completedCustomers.map((customer) => (
              <div
                key={customer.id || customer._id}
                className="rounded-xl border border-green-200 bg-green-50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {customer.name}
                  </p>

                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Completed
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  {customer.phone}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Follow-up date: {formatDate(customer.followUpDate)}
                </p>
                 <NextFollowUp customer={customer} onReschedule={onReschedule} />
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
