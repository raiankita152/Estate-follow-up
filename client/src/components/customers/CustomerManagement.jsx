import { useMemo, useState } from "react";
import { Search, Users, X } from "lucide-react";
import AddCustomer from "../AddCustomer";
import CustomerCard from "./CustomerCard";

export default function CustomerManagement({
  customers,
  isLoading,
  onSaveCustomer,
  onViewCustomer,
}) {
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");

  const locations = useMemo(
    () =>
      [...new Set(
        customers
          .map((customer) => customer.location?.trim())
          .filter(Boolean)
      )].sort(),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        customer.name?.toLowerCase().includes(search) ||
        String(customer.phone || "").toLowerCase().includes(search);

      const matchesProperty =
        propertyFilter === "All" ||
        customer.propertyType === propertyFilter;

      const matchesLocation =
        locationFilter === "All" ||
        customer.location?.trim() === locationFilter;

      return matchesSearch && matchesProperty && matchesLocation;
    });
  }, [customers, searchTerm, propertyFilter, locationFilter]);

  function clearFilters() {
    setSearchTerm("");
    setPropertyFilter("All");
    setLocationFilter("All");
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">
          Customer Management
        </h3>

        <button
          onClick={() => setShowForm((current) => !current)}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          {showForm ? "Close form" : "Add customer"}
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <AddCustomer
            onSave={onSaveCustomer}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {isLoading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
          Loading customers...
        </p>
      ) : customers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Users className="mx-auto mb-3 text-slate-400" size={30} />
          <p className="font-medium text-slate-700">
            No customers added yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add a customer to start tracking follow-ups.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={19}
              />

              <input
                type="text"
                placeholder="Search by name or phone number..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-10 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={propertyFilter}
                onChange={(event) => setPropertyFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-600"
              >
                <option value="All">All Property Types</option>
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Plot Freehold">Plot Freehold</option>
                <option value="Plot Authority">Plot Authority</option>
                <option value="Studio Apartment">Studio Apartment</option>
              </select>

              <select
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-600"
              >
                <option value="All">All Locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {filteredCustomers.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-800">
                  {customers.length}
                </span>{" "}
                customers
              </p>

              {(searchTerm ||
                propertyFilter !== "All" ||
                locationFilter !== "All") && (
                <button
                  onClick={clearFilters}
                  className="text-sm font-semibold text-blue-700 hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Search
                className="mx-auto mb-3 text-slate-400"
                size={30}
              />
              <p className="font-medium text-slate-700">
                No matching customers found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or filters.
              </p>
              <button
                onClick={clearFilters}
                className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCustomers.map((customer) => (
                <CustomerCard
                  key={customer.id || customer._id}
                  customer={customer}
                  onViewDetails={() => onViewCustomer(customer)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
