
import { useState } from "react";
import { CheckCircle, CalendarDays, Clock, Pencil, Check } from "lucide-react";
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

  async function handleSave() {
  const today = getTodayDate();

  if (!followUpDate) {
    alert("Please select a follow-up date.");
    return;
  }

  if (followUpDate < today) {
    alert("Follow-up date cannot be in the past. Please select today or a future date.");
    return;
  }

  setIsSaving(true);

  const saved = await onReschedule(
    customer,
    followUpDate,
    followUpTime
  );

  setIsSaving(false);

  if (saved) {
    setIsEditing(false);
  }
}

    setIsSaving(true);

    const saved = await onReschedule(
      customer,
      followUpDate,
      followUpTime
    );

    setIsSaving(false);

    if (saved) {
      setIsEditing(false);
    }
  }

  async function handleComplete() {
    const confirmed = window.confirm(
      `Mark the follow-up for ${customer.name} as completed?`
    );

    if (!confirmed) return;

    setIsSaving(true);
    await onComplete(customer);
    setIsSaving(false);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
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
  onChange={(event) => setFollowUpDate(event.target.value)}
  required
  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
/>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Follow-up time
            </label>
            <input
              type="time"
              value={followUpTime}
              onChange={(event) => setFollowUpTime(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>

            <button
              type="button"
              onClick={() => setIsEditing(false)}
              disabled={isSaving}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!isEditing && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Pencil size={15} />
            Edit
          </button>

          <button
            type="button"
            onClick={handleComplete}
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

function ReminderSection({ title, customers, onReschedule, onComplete }) {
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
      <ReminderSection
        title="Overdue calls"
        customers={overdueCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

      <ReminderSection
        title="Today's calls"
        customers={todayCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

      <ReminderSection
        title="Upcoming calls"
        customers={upcomingCustomers}
        onReschedule={onReschedule}
        onComplete={onComplete}
      />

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
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
