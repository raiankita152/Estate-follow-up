import {
  ArrowLeft,
  Building2,
  CalendarDays,
  FileText,
  MapPin,
  Phone,
} from "lucide-react";
import { getTodayDate, formatDate } from "../../utils/date";
import CustomerActions from "./CustomerActions";

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
      <div className="mt-0.5 text-blue-700">
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 wrap-break-word text-sm font-semibold text-slate-800">          {value}
        </p>
      </div>
    </div>
  );
}

export default function CustomerDetails({ customer, onBack, onUpdate, onDelete }) {  
  const today = getTodayDate();
  const followUpDate = customer.followUpDate;

  let followUpStatus = "Not scheduled";
  let statusClasses = "bg-slate-100 text-slate-600";

   if (customer.followUpStatus === "completed") {
    followUpStatus = "Completed";
    statusClasses = "bg-green-50 text-green-700";
  } else if (followUpDate) {
    if (followUpDate < today) {
      followUpStatus = "Overdue";
      statusClasses = "bg-red-50 text-red-700";
    } else if (followUpDate === today) {
      followUpStatus = "Today";
      statusClasses = "bg-blue-50 text-blue-700";
    } else {
      followUpStatus = "Upcoming";
      statusClasses = "bg-green-50 text-green-700";
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
      >
        <ArrowLeft size={18} />
        Back to customers
      </button>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-blue-700 p-5 text-white sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-blue-100">Customer profile</p>
              <h3 className="mt-1 text-2xl font-bold">
                {customer.name || "Unnamed customer"}
              </h3>
              <p className="mt-1 text-sm text-blue-100">
                {customer.propertyType || "Property type not specified"}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Building2 size={25} />
            </div>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          <div>
            <h4 className="mb-3 text-base font-semibold text-slate-900">
              Contact information
            </h4>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailItem
                icon={Phone}
                label="Phone number"
                value={customer.phone || "Not provided"}
              />
              <DetailItem
                icon={MapPin}
                label="Location"
                value={customer.location || "Not provided"}
              />
              <DetailItem
                icon={Building2}
                label="Property type"
                value={customer.propertyType || "Not specified"}
              />
              <DetailItem
                icon={CalendarDays}
                label="Follow-up date"
                value={formatDate(customer.followUpDate)}
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-slate-900">
                Follow-up status
              </h4>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses}`}>
                {followUpStatus}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {followUpDate
                ? `Scheduled for ${formatDate(followUpDate)}.`
                : "No follow-up date has been scheduled for this customer."}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <h4 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
              <FileText size={18} />
              Notes
            </h4>
            <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              {customer.notes?.trim() || "No notes have been added."}
            </p>
          </div>

          {customer._id || customer.id ? (
            <p className="border-t border-slate-100 pt-4 text-xs text-slate-400">
              Customer ID: {customer._id || customer.id}
            </p>
          ) : null}
        </div>
      </div>

      <CustomerActions customer={customer} onUpdate={onUpdate} onDelete={onDelete} />
      
      {customer.phone && (
        <a
          href={`tel:${String(customer.phone).replace(/[^\d+]/g, "")}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          <Phone size={18} />
          Call customer
        </a>
      )}
    </section>
  );
}
