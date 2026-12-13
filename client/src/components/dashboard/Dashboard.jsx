import { CalendarDays, Clock, Users } from "lucide-react";
import CustomerCard from "../customers/CustomerCard";
import EmptyMessage from "../common/EmptyMessage";
import SummaryCard from "./SummaryCard";

export default function Dashboard({
  customers,
  todayCustomers,
  overdueCustomers,
  upcomingCustomers,
  isLoading,
  onViewReminders,
  onViewCustomers,
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-blue-700 p-5 text-white shadow-sm">
        <p className="text-sm text-blue-100">
          Your follow-up schedule
        </p>

        <h3 className="mt-2 text-3xl font-bold">
          Today's calls
        </h3>

        <p className="mt-2 text-sm text-blue-100">
          Stay connected with your customers.
        </p>

        <button
          onClick={onViewReminders}
          className="mt-5 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
        >
          View reminders
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryCard
          title="Total customers"
          value={isLoading ? "..." : customers.length}
          icon={Users}
          onClick={onViewCustomers}
        />

        <SummaryCard
          title="Today's calls"
          value={isLoading ? "..." : todayCustomers.length}
          icon={CalendarDays}
        />

        <SummaryCard
          title="Overdue calls"
          value={isLoading ? "..." : overdueCustomers.length}
          icon={Clock}
        />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Today's schedule
          </h3>
          <button
            onClick={onViewReminders}
            className="text-sm font-medium text-blue-700"
          >
            View all
          </button>
        </div>

        {isLoading ? (
          <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
            Loading schedule...
          </p>
        ) : todayCustomers.length === 0 ? (
          <EmptyMessage message="No follow-ups scheduled for today." />
        ) : (
          <div className="space-y-3">
            {todayCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-slate-900">
          Upcoming follow-ups
        </h3>

        {isLoading ? (
          <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
            Loading upcoming follow-ups...
          </p>
        ) : upcomingCustomers.length === 0 ? (
          <EmptyMessage message="No upcoming follow-ups." />
        ) : (
          <div className="space-y-3">
            {upcomingCustomers.slice(0, 3).map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
