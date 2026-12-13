import CustomerCard from "../customers/CustomerCard";
import EmptyMessage from "../common/EmptyMessage";

export default function Reminders({
  todayCustomers,
  overdueCustomers,
  upcomingCustomers,
  isLoading,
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
      <section>
        <h3 className="mb-3 text-lg font-semibold text-red-700">
          Overdue calls ({overdueCustomers.length})
        </h3>

        {overdueCustomers.length === 0 ? (
          <EmptyMessage message="No overdue follow-ups." />
        ) : (
          <div className="space-y-3">
            {overdueCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-blue-700">
          Today's calls ({todayCustomers.length})
        </h3>

        {todayCustomers.length === 0 ? (
          <EmptyMessage message="No calls scheduled for today." />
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
          Upcoming calls ({upcomingCustomers.length})
        </h3>

        {upcomingCustomers.length === 0 ? (
          <EmptyMessage message="No upcoming calls scheduled." />
        ) : (
          <div className="space-y-3">
            {upcomingCustomers.map((customer) => (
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
