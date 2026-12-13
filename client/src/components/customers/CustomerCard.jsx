import { Phone, MapPin, CalendarDays } from "lucide-react";
import { formatDate } from "../../utils/date";

export default function CustomerCard({ customer, onViewDetails }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold text-slate-900">
          {customer.name}
        </p>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          {customer.propertyType || "Property not specified"}
        </span>
      </div>

      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <Phone size={15} />
          {customer.phone}
        </p>

        {customer.location && (
          <p className="flex items-center gap-2">
            <MapPin size={15} />
            {customer.location}
          </p>
        )}

        <p className="flex items-center gap-2">
          <CalendarDays size={15} />
          Follow-up: {formatDate(customer.followUpDate)}
        </p>

        {customer.notes && (
          <p className="border-t border-slate-100 pt-2">
            Notes: {customer.notes}
          </p>
        )}
      </div>

      {onViewDetails && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onViewDetails}
            className="w-full rounded-lg bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            View details
          </button>
        </div>
      )}
    </div>
  );
}
