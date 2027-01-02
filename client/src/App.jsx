
import API_URL from "./config/api";

import { useEffect, useState, useCallback } from "react";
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
import ResetPassword from "./components/ResetPassword";
import Toast from "./components/common/Toast";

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

  const [toast, setToast] = useState(null);

  // Display in-app notifications.
  const showToast = useCallback((message, type = "info") => {
    setToast({
      message,
      type,
      id: Date.now(),
    });
  }, []);

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  // Fetch customers.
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

  // Check existing login session.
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

  // After successful login or registration.
  async function handleLogin(user) {
    setAuthUser(user);
    setActivePage("home");
    setCustomers([]);

    await loadCustomers();

    showToast("Welcome to EstateFollow!", "success");
  }

  // Logout employee.
  async function handleLogout() {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not log out.");
      }

      setAuthUser(null);
      setCustomers([]);
      setSelectedCustomer(null);
      setActivePage("home");
      setLoadError("");
      setToast(null);
    } catch (error) {
      console.error("Logout error:", error);

      showToast(
        error.message || "Logout failed. Please try again.",
        "error"
      );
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

      showToast("Customer added successfully.", "success");

      if (
        customer.followUpDate &&
        customer.followUpTime &&
        !data.calendarEventCreated
      ) {
        showToast(
          data.calendarMessage ||
            "Customer saved, but Google Calendar event was not created.",
          "warning"
        );
      }

      return true;
    } catch (error) {
      console.error("Error saving customer:", error);

      showToast(
        error.message || "Could not save customer.",
        "error"
      );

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
          body: JSON.stringify({
            followUpDate,
            followUpTime,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not reschedule follow-up."
        );
      }

      setCustomers((current) =>
        current.map((item) =>
          (item.id || item._id) === customerId
            ? data.customer
            : item
        )
      );

      showToast("Follow-up rescheduled successfully.", "success");

      if (data.calendarSynced === false) {
        showToast(
          data.calendarMessage ||
            "Follow-up saved, but Google Calendar did not sync.",
          "warning"
        );
      }

      return true;
    } catch (error) {
      console.error("Rescheduling error:", error);

      showToast(
        error.message || "Could not reschedule follow-up.",
        "error"
      );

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
        throw new Error(
          data.message || "Could not complete follow-up."
        );
      }

      setCustomers((current) =>
        current.map((item) =>
          (item.id || item._id) === customerId
            ? data.customer
            : item
        )
      );

      showToast("Follow-up marked as completed.", "success");

      if (data.calendarSynced === false) {
        showToast(
          data.calendarMessage ||
            "Follow-up completed, but Google Calendar did not sync.",
          "warning"
        );
      }

      return true;
    } catch (error) {
      console.error("Completion error:", error);

      showToast(
        error.message || "Could not mark follow-up completed.",
        "error"
      );

      return false;
    }
  }

    // Edit customer details.
  async function handleUpdateCustomer(customer, changes) {
    try {
      const id = customer.id || customer._id;
      const response = await fetch(`${API_URL}/customers/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update customer.");
      }

      setCustomers((current) =>
        current.map((item) => ((item.id || item._id) === id ? data.customer : item))
      );
      setSelectedCustomer(data.customer);

      if (data.calendarSynced) {
        showToast("Customer updated.", "success");
      } else {
        showToast("Customer updated, but Google Calendar did not sync.", "warning");
      }

      return true;
    } catch (error) {
      showToast(error.message || "Could not update customer.", "error");
      return false;
    }
  }

  // Delete customer.
  async function handleDeleteCustomer(customer) {
    try {
      const id = customer.id || customer._id;
      const response = await fetch(`${API_URL}/customers/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete customer.");
      }

      setCustomers((current) => current.filter((item) => (item.id || item._id) !== id));
      handleBackToCustomers();

      if (data.calendarSynced) {
        showToast("Customer deleted.", "success");
      } else {
        showToast("Customer deleted, but remove the Google Calendar event by hand.", "warning");
      }

      return true;
    } catch (error) {
      showToast(error.message || "Could not delete customer.", "error");
      return false;
    }
  }

  // View customer details.
  function handleViewCustomer(customer) {
    setSelectedCustomer(customer);
    setActivePage("customer-details");
  }

  // Return to customers.
  function handleBackToCustomers() {
    setSelectedCustomer(null);
    setActivePage("customers");
  }

  // Navigate to add customer.
  function handleAddCustomer() {
    setActivePage("customers");
  }

  // Check authentication.
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">
          Checking your login session...
        </p>
      </div>
    );
  }

  // Show Reset Password page when reset link is opened.
  const isResetPasswordPage =
    window.location.pathname.startsWith("/reset-password/");

  if (isResetPasswordPage) {
    return <ResetPassword />;
  }

  // Show Login/Register.
  if (!authUser) {
    return <Auth onLogin={handleLogin} />;
  }

  const today = getTodayDate();

  const completedCustomers = customers.filter(
    (customer) => customer.followUpStatus === "completed"
  );

   const todayCustomers = customers.filter(
    (customer) =>
      customer.followUpDate === today &&
      customer.followUpStatus !== "completed"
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

      {/* In-app toast notification */}
      <Toast toast={toast} onClose={closeToast} />

      <TopHeader onAddCustomer={handleAddCustomer} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:ml-64">

        {/* Page header */}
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

        {/* Customer loading error */}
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

        {/* Dashboard */}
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

        {/* Customer management */}
        {activePage === "customers" && (
          <CustomerManagement
            customers={customers}
            isLoading={isLoading}
            onSaveCustomer={handleSaveCustomer}
            onViewCustomer={handleViewCustomer}
          />
        )}

        {/* Customer details */}
        {activePage === "customer-details" && selectedCustomer && (
          <CustomerDetails
            customer={selectedCustomer}
            onBack={handleBackToCustomers}
            onUpdate={handleUpdateCustomer}
            onDelete={handleDeleteCustomer}
          />
        )}

        {/* Reminders */}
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

        {/* Settings */}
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
