
import { useEffect, useState } from "react";
import api from "../api/axios";

function OrdersTable() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const limit = 5;

  useEffect(() => {
    setLoading(true);
    setError("");

    api.get("/orders", {
      params: {
        page,
        limit
      }
    })
      .then((response) => {
        setOrders(response.data.orders);
        setTotalPages(response.data.total_pages);
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to load orders");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [page]);

  if (loading) {
    return <h3 style={{ padding: "20px" }}>Loading Orders...</h3>;
  }

  if (error) {
    return <h3 style={{ padding: "20px", color: "red" }}>{error}</h3>;
  }

  return (
    <div style={containerStyle}>

      <h2>Orders Details</h2>
      <p style={{ color: "#64748b" }}>
        Click any order row to see its details.
      </p>

      {/* Responsive Table */}
      <div style={tableContainerStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Order ID</th>
              <th style={thStyle}>Date</th>
              <th style={thStyle}>Product</th>
              <th style={thStyle}>Category</th>
              <th style={thStyle}>Quantity</th>
              <th style={thStyle}>Revenue</th>
              <th style={thStyle}>Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan="7" style={emptyStyle}>
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order, index) => (
                <tr
                  key={`${order.order_id}-${order.product_id}-${index}`}
                  onClick={() =>
                    setSelectedOrder(
                      selectedOrder === index ? null : index
                    )
                  }
                  style={{
                    ...trStyle,
                    background:
                      selectedOrder === index ? "#eff6ff" : "white"
                  }}
                >
                  <td style={tdStyle}>{order.order_id}</td>
                  <td style={tdStyle}>{order.order_date}</td>
                  <td style={tdStyle}>{order.ProductName || "Unknown"}</td>
                  <td style={tdStyle}>{order.Category || "Unknown"}</td>
                  <td style={tdStyle}>{order.qty}</td>
                  <td style={tdStyle}>
                    ${Number(order.revenue).toLocaleString("en-US")}
                  </td>
                  <td style={tdStyle}>
                    <span style={{
                      ...statusStyle,
                      background:
                        order.status === "Delayed" ? "#fee2e2" : "#dcfce7",
                      color:
                        order.status === "Delayed" ? "#b91c1c" : "#15803d"
                    }}>
                      {order.status || "Unknown"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Selected Order Details */}
      {selectedOrder !== null && orders[selectedOrder] && (
        <div style={detailStyle}>
          <h3>Selected Order Details</h3>

          <p><b>Order ID:</b> {orders[selectedOrder].order_id}</p>
          <p><b>Date:</b> {orders[selectedOrder].order_date}</p>
          <p><b>Product:</b> {orders[selectedOrder].ProductName || "Unknown"}</p>
          <p><b>Category:</b> {orders[selectedOrder].Category || "Unknown"}</p>
          <p><b>Quantity:</b> {orders[selectedOrder].qty}</p>
          <p><b>Price:</b> ${orders[selectedOrder].price}</p>
          <p><b>Total Revenue:</b> ${orders[selectedOrder].revenue}</p>
          <p><b>Status:</b> {orders[selectedOrder].status}</p>

          <button
            style={closeButtonStyle}
            onClick={() => setSelectedOrder(null)}
          >
            Close Details
          </button>
        </div>
      )}

      {/* Responsive Pagination */}
      <div style={paginationStyle}>
        <button
          style={pageButtonStyle}
          disabled={page === 1}
          onClick={() => {
            setPage(page - 1);
            setSelectedOrder(null);
          }}
        >
          Previous
        </button>

        <span style={{ fontWeight: "bold" }}>
          Page {page} of {totalPages}
        </span>

        <button
          style={pageButtonStyle}
          disabled={page >= totalPages}
          onClick={() => {
            setPage(page + 1);
            setSelectedOrder(null);
          }}
        >
          Next
        </button>
      </div>

    </div>
  );
}

// Styling

const containerStyle = {
  marginTop: "40px",
  padding: "20px",
  background: "#ffffff",
  borderRadius: "12px",
  border: "1px solid #e2e8f0",
  width: "100%",
  boxSizing: "border-box"
};

const tableContainerStyle = {
  width: "100%",
  overflowX: "auto",
  borderRadius: "8px"
};

const tableStyle = {
  width: "100%",
  minWidth: "750px",
  borderCollapse: "collapse",
  textAlign: "left",
  background: "white"
};

const thStyle = {
  background: "#1e293b",
  color: "white",
  padding: "14px",
  whiteSpace: "nowrap"
};

const tdStyle = {
  padding: "14px",
  borderBottom: "1px solid #e2e8f0",
  whiteSpace: "nowrap"
};

const trStyle = {
  cursor: "pointer"
};

const emptyStyle = {
  textAlign: "center",
  padding: "25px"
};

const statusStyle = {
  padding: "5px 10px",
  borderRadius: "20px",
  fontSize: "13px",
  fontWeight: "bold"
};

const detailStyle = {
  background: "#eff6ff",
  padding: "20px",
  marginTop: "20px",
  borderRadius: "10px",
  overflowWrap: "anywhere"
};

const paginationStyle = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  alignItems: "center",
  gap: "15px",
  marginTop: "25px"
};

const pageButtonStyle = {
  padding: "10px 18px",
  border: "none",
  borderRadius: "6px",
  background: "#2563eb",
  color: "white",
  cursor: "pointer"
};

const closeButtonStyle = {
  padding: "9px 16px",
  border: "none",
  borderRadius: "6px",
  background: "#2563eb",
  color: "white",
  cursor: "pointer"
};

export default OrdersTable;
