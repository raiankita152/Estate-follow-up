import API_URL from "./config/api";

import { useEffect, useState } from "react";
import {
  House,
  Users,
  CalendarDays,
  SettingsIcon,
  LogOut,
} from "lucide-react";

import Dashboard from "./components/dashboard/Dashboard";
import CustomerManagement from "./components/customers/CustomerManagement";
import CustomerDetails from "./components/customers/CustomerDetails";
import Reminders from "./components/reminders/Reminders";
import TopHeader from "./components/layout/TopHeader";
import Navigation from "./components/layout/Navigation";
import Settings from "./components/Settings";
import Auth from "./components/Auth";
import { getTodayDate } from "./utils/date";


const navigation = [
  { id: "home", label: "Home", icon: House },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reminders", label: "Reminders", icon: CalendarDays },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const pageTitles = {
  home: "Dashboard",
  customers: "Customers",
  reminders: "Reminders",
  settings: "Settings",
  "customer-details": "Customer Details",
};

function App() {
  const [activePage, setActivePage] = useState("home");
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Fetch customers using the logged-in employee's cookie.
  async function loadCustomers() {
    try {
      setIsLoading(true);
      setLoadError("");

      const response = await fetch(`${API_URL}/customers`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load customers.");
      }

      setCustomers(data.customers || []);
    } catch (error) {
      console.error("Error loading customers:", error);
      setLoadError(error.message || "Unable to load customers.");
    } finally {
      setIsLoading(false);
    }
  }

  // Check whether the employee already has a valid login session.
  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
        });

        if (!response.ok) {
          setAuthUser(null);
          return;
        }

        const data = await response.json();

        setAuthUser(data.user);
        await loadCustomers();
      } catch (error) {
        console.error("Authentication check failed:", error);
        setAuthUser(null);
      } finally {
        setIsCheckingAuth(false);
      }
    }

    checkAuth();
  }, []);

  // Called after successful login or registration.
  async function handleLogin(user) {
    setAuthUser(user);
    setActivePage("home");
    setCustomers([]);
    await loadCustomers();
  }

  // Logout employee.
  async function handleLogout() {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Could not log out.");
      }

      setAuthUser(null);
      setCustomers([]);
      setSelectedCustomer(null);
      setActivePage("home");
      setLoadError("");
    } catch (error) {
      console.error("Logout error:", error);
      alert(error.message || "Logout failed.");
    }
  }

  // Add customer.
  async function handleSaveCustomer(customer) {
    try {
      const response = await fetch(`${API_URL}/customers`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(customer),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save customer.");
      }

      setCustomers((current) => [data.customer, ...current]);
      if (customer.followUpDate && customer.followUpTime && !data.calendarEventCreated) {
        alert(data.calendarMessage || "Customer saved, but the Google Calendar event was not created.");
      }
      return true;
    } catch (error) {
      console.error("Error saving customer:", error);
      alert(error.message || "Could not save customer.");
      return false;
    }
  }

  // Reschedule follow-up.
  async function handleRescheduleFollowUp(
    customer,
    followUpDate,
    followUpTime
  ) {
    try {
      const customerId = customer.id || customer._id;

      const response = await fetch(
        `${API_URL}/customers/${customerId}/follow-up`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ followUpDate, followUpTime }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not reschedule follow-up.");
      }

      setCustomers((current) =>
        current.map((item) =>
          (item.id || item._id) === customerId ? data.customer : item
        )
      );

      if (data.calendarSynced === false) {
        alert(data.calendarMessage || "Follow-up saved, but Google Calendar did not sync.");
      }
      return true;
    } catch (error) {
      console.error("Rescheduling error:", error);
      alert(error.message || "Could not reschedule follow-up.");
      return false;
    }
  }

  // Complete follow-up.
  async function handleCompleteFollowUp(customer) {
    try {
      const customerId = customer.id || customer._id;

      const response = await fetch(
        `${API_URL}/customers/${customerId}/complete`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not complete follow-up.");
      }

      setCustomers((current) =>
        current.map((item) =>
          (item.id || item._id) === customerId ? data.customer : item
        )
      );

      if (data.calendarSynced === false) {
        alert(data.calendarMessage || "Follow-up completed, but Google Calendar did not sync.");
      }
      return true;
    } catch (error) {
      console.error("Completion error:", error);
      alert(error.message || "Could not mark follow-up completed.");
      return false;
    }
  }

  function handleViewCustomer(customer) {
    setSelectedCustomer(customer);
    setActivePage("customer-details");
  }

  function handleBackToCustomers() {
    setSelectedCustomer(null);
    setActivePage("customers");
  }

  function handleAddCustomer() {
    setActivePage("customers");
  }

  // Show authentication check while checking the saved cookie.
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">
          Checking your login session...
        </p>
      </div>
    );
  }

  // Show Login/Register when employee is not authenticated.
  if (!authUser) {
    return <Auth onLogin={handleLogin} />;
  }

  const today = getTodayDate();

  const completedCustomers = customers.filter(
    (customer) => customer.followUpStatus === "completed"
  );

  const todayCustomers = customers.filter(
    (customer) => customer.followUpDate === today
  );

  const overdueCustomers = customers.filter(
    (customer) =>
      customer.followUpDate &&
      customer.followUpDate < today &&
      customer.followUpStatus !== "completed"
  );

  const upcomingCustomers = customers
    .filter(
      (customer) =>
        customer.followUpDate &&
        customer.followUpDate > today &&
        customer.followUpStatus !== "completed"
    )
    .sort((a, b) =>
      a.followUpDate.localeCompare(b.followUpDate)
    );

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <TopHeader onAddCustomer={handleAddCustomer} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:ml-64">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">
              Real Estate Customer Management
            </p>

            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              {pageTitles[activePage]}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Logged in as {authUser.name} ({authUser.email})
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

        {loadError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}

            <button
              onClick={loadCustomers}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {activePage === "home" && (
          <Dashboard
            customers={customers}
            todayCustomers={todayCustomers}
            overdueCustomers={overdueCustomers}
            upcomingCustomers={upcomingCustomers}
            isLoading={isLoading}
            onViewReminders={() => setActivePage("reminders")}
            onViewCustomers={() => setActivePage("customers")}
          />
        )}

        {activePage === "customers" && (
          <CustomerManagement
            customers={customers}
            isLoading={isLoading}
            onSaveCustomer={handleSaveCustomer}
            onViewCustomer={handleViewCustomer}
          />
        )}

        {activePage === "customer-details" && selectedCustomer && (
          <CustomerDetails
            customer={selectedCustomer}
            onBack={handleBackToCustomers}
          />
        )}

        {activePage === "reminders" && (
          <Reminders
            todayCustomers={todayCustomers}
            overdueCustomers={overdueCustomers}
            upcomingCustomers={upcomingCustomers}
            completedCustomers={completedCustomers}
            isLoading={isLoading}
            onReschedule={handleRescheduleFollowUp}
            onComplete={handleCompleteFollowUp}
          />
        )}

        {activePage === "settings" && <Settings />}
      </main>

      <Navigation
        navigation={navigation}
        activePage={activePage}
        onNavigate={setActivePage}
      />
    </div>
  );
}

export default App;
