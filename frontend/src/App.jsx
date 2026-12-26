
import { useEffect, useState } from "react";
import api from "./api/axios";
import OrdersTable from "./components/OrdersTable";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid
} from "recharts";

function App() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Revenue or Orders mode
  const [viewMode, setViewMode] = useState("revenue");

  // Currency conversion states
  const [exchangeRate, setExchangeRate] = useState(null);
  const [currencyDate, setCurrencyDate] = useState("");
  const [currencyLoading, setCurrencyLoading] = useState(true);
  const [currencyError, setCurrencyError] = useState("");

  const [filters, setFilters] = useState({
    start_date: "",
    end_date: "",
    category: "",
    status: ""
  });

  // Fetch analytics data
  useEffect(() => {
    setLoading(true);
    setError("");

    api.get("/analytics/filtered-summary", {
      params: filters
    })
      .then((response) => {
        setAnalytics(response.data);
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to load dashboard data");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [filters]);

  // Fetch USD to INR exchange rate
  useEffect(() => {
    api.get("/currency/usd-to-inr")
      .then((response) => {
        setExchangeRate(response.data.rate);
        setCurrencyDate(response.data.date);
      })
      .catch((err) => {
        console.error(err);
        setCurrencyError("Currency conversion unavailable");
      })
      .finally(() => {
        setCurrencyLoading(false);
      });
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function clearFilters() {
    setFilters({
      start_date: "",
      end_date: "",
      category: "",
      status: ""
    });
  }

  if (loading) {
    return <h2 style={{ padding: "30px" }}>Loading Dashboard...</h2>;
  }

  if (error) {
    return <h2 style={{ padding: "30px" }}>{error}</h2>;
  }

  if (!analytics) return null;

  const isRevenueMode = viewMode === "revenue";

  // Calculate INR revenue
  const inrRevenue =
    exchangeRate !== null
      ? Number(analytics.total_revenue) * exchangeRate
      : null;

  // Category chart data
  const categoryValues = isRevenueMode
    ? analytics.category_revenue || {}
    : analytics.category_orders || {};

  const categoryData = Object.entries(categoryValues).map(
    ([name, value]) => ({
      name,
      value
    })
  );

  // Trend chart data
  const trendData = isRevenueMode
    ? analytics.revenue_trend || []
    : analytics.orders_trend || [];

  // Delivery Performance Data
  const deliveryData = [
    {
      name: "Delivered",
      value: Math.max(
        analytics.total_orders - analytics.delayed_orders,
        0
      )
    },
    {
      name: "Delayed",
      value: analytics.delayed_orders
    }
  ];

  const COLORS = ["#16a34a", "#ef4444"];

  return (
    <div style={mainStyle}>

      <h1>Orders Analytics Dashboard</h1>

      <p>
        Monitor your orders, revenue and delivery performance.
      </p>

      {/* Revenue / Orders Toggle */}
      <h2>Dashboard View</h2>

      <div style={toggleStyle}>
        <button
          onClick={() => setViewMode("revenue")}
          style={{
            ...toggleButtonStyle,
            ...(isRevenueMode ? activeButtonStyle : {})
          }}
        >
          Revenue
        </button>

        <button
          onClick={() => setViewMode("orders")}
          style={{
            ...toggleButtonStyle,
            ...(!isRevenueMode ? activeButtonStyle : {})
          }}
        >
          Orders
        </button>
      </div>

      {/* Filters */}
      <h2>Filters</h2>

      <div style={filterStyle}>

        <label>
          Start Date
          <input
            type="date"
            name="start_date"
            value={filters.start_date}
            onChange={handleChange}
          />
        </label>

        <label>
          End Date
          <input
            type="date"
            name="end_date"
            value={filters.end_date}
            onChange={handleChange}
          />
        </label>

        <label>
          Category
          <select
            name="category"
            value={filters.category}
            onChange={handleChange}
          >
            <option value="">All Categories</option>
            <option value="Electronics">Electronics</option>
            <option value="Furniture">Furniture</option>
          </select>
        </label>

        <label>
          Status
          <select
            name="status"
            value={filters.status}
            onChange={handleChange}
          >
            <option value="">All Statuses</option>
            <option value="Delivered">Delivered</option>
            <option value="Delayed">Delayed</option>
          </select>
        </label>

        <button onClick={clearFilters}>
          Clear Filters
        </button>

      </div>

      {/* KPI Cards */}
      <div style={cardsStyle}>

        <div style={cardStyle}>
          <h3>Total Orders</h3>
          <h1>{analytics.total_orders}</h1>
        </div>

        <div style={cardStyle}>
          <h3>Total Revenue</h3>

          <h2>
            ${Number(analytics.total_revenue).toLocaleString("en-US")}
          </h2>

          <p>USD (assumed)</p>

          <hr />

          <h2 style={{ color: "#15803d" }}>
            {currencyLoading
              ? "Loading INR..."
              : inrRevenue !== null
                ? `₹${inrRevenue.toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                  })}`
                : "Unavailable"}
          </h2>

          <p>Indian Rupees (INR)</p>

          {currencyError && (
            <p style={{ color: "red" }}>{currencyError}</p>
          )}

          {exchangeRate !== null && (
            <small>
              1 USD = ₹{exchangeRate} | Rate date: {currencyDate}
            </small>
          )}
        </div>

        <div style={cardStyle}>
          <h3>Delayed Orders</h3>
          <h1>{analytics.delayed_orders}</h1>
        </div>

      </div>

      {/* Charts */}
      <div style={chartsStyle}>

        {/* Trend Chart */}
        <div style={chartStyle}>
          <h2>
            {isRevenueMode ? "Revenue Trend (USD)" : "Orders Trend"}
          </h2>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="order_date" />
              <YAxis />

              <Tooltip
                formatter={(value) =>
                  isRevenueMode
                    ? [`$${value}`, "Revenue"]
                    : [value, "Orders"]
                }
              />

              <Legend />

              <Line
                type="monotone"
                dataKey={isRevenueMode ? "revenue" : "orders"}
                name={isRevenueMode ? "Revenue (USD)" : "Orders"}
                stroke="#2563eb"
                strokeWidth={3}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Chart */}
        <div style={chartStyle}>
          <h2>
            {isRevenueMode
              ? "Revenue by Category (USD)"
              : "Orders by Category"}
          </h2>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />

              <Tooltip
                formatter={(value) =>
                  isRevenueMode
                    ? [`$${value}`, "Revenue"]
                    : [value, "Orders"]
                }
              />

              <Bar
                dataKey="value"
                name={isRevenueMode ? "Revenue (USD)" : "Orders"}
                fill="#2563eb"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Delivery Performance Chart */}
        <div style={chartStyle}>
          <h2>Delivery Performance</h2>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={deliveryData}
                dataKey="value"
                nameKey="name"
                outerRadius={100}
                label
              >
                {deliveryData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={COLORS[index]}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* Orders Table */}
      <OrdersTable />

    </div>
  );
}

// Main Dashboard Styling
const mainStyle = {
  padding: "30px",
  fontFamily: "Arial, sans-serif",
  background: "#f8fafc",
  minHeight: "100vh"
};

// Toggle Styling
const toggleStyle = {
  display: "flex",
  gap: "10px",
  marginBottom: "25px"
};

const toggleButtonStyle = {
  padding: "10px 25px",
  border: "1px solid #2563eb",
  borderRadius: "6px",
  background: "white",
  color: "#2563eb",
  cursor: "pointer",
  fontSize: "15px"
};

const activeButtonStyle = {
  background: "#2563eb",
  color: "white"
};

// Filter Styling
const filterStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "15px",
  alignItems: "end",
  marginBottom: "25px"
};

// KPI Cards Styling
const cardsStyle = {
  display: "flex",
  gap: "20px",
  flexWrap: "wrap"
};

const cardStyle = {
  background: "#f0f4f8",
  padding: "25px",
  borderRadius: "12px",
  minWidth: "180px",
  flex: 1
};

// Charts Styling
const chartsStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
  gap: "25px",
  marginTop: "35px"
};

const chartStyle = {
  background: "#ffffff",
  padding: "20px",
  borderRadius: "12px",
  border: "1px solid #ddd",
  minWidth: 0
};

export default App;
