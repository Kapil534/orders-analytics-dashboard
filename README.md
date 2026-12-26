# Orders Analytics Dashboard

A full-stack web application that processes order, product, and shipment data to generate useful business analytics through an interactive dashboard.

## 1. Project Overview

The Orders Analytics Dashboard helps users monitor order information, revenue, product categories, and delivery performance.

The application reads CSV, JSON, and XML files, stores the processed data in an SQLite database, and displays analytics through a React dashboard.

## 2. Technologies Used

### Backend
- Python
- FastAPI
- Pandas
- SQLite
- HTTPX
- XML processing (lxml)

### Frontend
- React.js
- Vite
- Axios
- Recharts
- JavaScript

## 3. Project Structure

```text
OfficeSolutionAI/
│
├── backend/
│   ├── data/
│   │   ├── Products.csv
│   │   ├── Orders.json
│   │   ├── Shipment.xml
│   │   └── Hit External API.xlsx
│   │
│   ├── database/
│   │   └── orders.db
│   │
│   ├── db/
│   │   └── database.py
│   │
│   └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js
│   │   ├── components/
│   │   │   └── OrdersTable.jsx
│   │   └── App.jsx
│   │
│   └── package.json
│
└── README.md
```

## 4. Backend Setup

Open the terminal and navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment on Windows:

```bash
.venv\Scripts\activate
```

Install the required packages:

```bash
pip install fastapi uvicorn pandas lxml python-multipart httpx
```

Start the backend server:

```bash
uvicorn main:app --reload
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

## 5. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
npm install axios recharts
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

http://localhost:5173

## 6. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Check backend status |
| GET | `/data/preview` | Preview input data |
| POST | `/ingest/csv` | Upload product CSV |
| POST | `/ingest/json` | Upload orders JSON |
| POST | `/ingest/xml` | Upload shipment XML |
| GET | `/analytics/summary` | Get analytics summary |
| GET | `/analytics/database-summary` | Get database analytics |
| GET | `/analytics/filtered-summary` | Get filtered analytics |
| GET | `/orders` | Get paginated orders |
| GET | `/currency/usd-to-inr` | Get USD to INR exchange rate |

## 7. Dashboard Features

- Total Orders KPI
- Total Revenue KPI
- Delayed Orders KPI
- Revenue Trend Chart
- Revenue by Category Chart
- Delivery Performance Chart
- Revenue / Orders toggle
- Date filters
- Category filters
- Order status filters
- Paginated Orders Table
- Order details on row selection
- USD to INR currency conversion
- Loading and error handling
- Responsive dashboard layout

## 8. Currency Conversion

The application uses the Frankfurter API to retrieve the latest available USD to INR exchange rate.

API:

https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR

The exchange rate is cached in the backend for one hour to reduce repeated API requests.

**Currency Assumption:** All original order prices and revenue values are assumed to be in USD because the supplied dataset does not specify a currency.

INR revenue is calculated using:

`INR Revenue = USD Revenue × Exchange Rate`

## 9. Expected Analytics Results

Based on the supplied exercise dataset:

| Metric | Expected Result |
|---|---:|
| Total Orders | 2 |
| Total Revenue | $2,800 |
| Delayed Orders | 1 |
| Electronics Revenue | $2,200 |
| Furniture Revenue | $600 |
| Electronics Orders | 1 |
| Furniture Orders | 1 |

## 10. Database

SQLite is used to store the processed data.

The database contains three main tables:

- Products
- Orders
- Shipments

The backend joins these tables to generate analytics and display order details.

## 11. Error Handling

The application includes:
- Input file validation during ingestion.
- API error handling.
- Loading indicators.
- Missing category and status handling using Unknown.
- Currency API error handling.
- Cached exchange rate to reduce repeated requests.

## 12. Conclusion

The Orders Analytics Dashboard demonstrates data ingestion, data processing, database management, REST API development, and interactive frontend visualization using Python and React.

The project converts raw business data into meaningful analytics that help users understand order performance, revenue distribution, and delivery status.