
from fastapi import FastAPI, UploadFile, File, HTTPException
from pathlib import Path
import pandas as pd
import json
import io
import httpx
import time
from fastapi.middleware.cors import CORSMiddleware
from db.database import get_connection, initialize_database



# APP CONFIGURATION

app = FastAPI(
    title="Orders Analytics API",
    description="Backend for Orders Analytics Dashboard",
    version="1.0.0"
)

currency_cache = {
    "rate": None,
    "date": None,
    "updated_at": 0
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    initialize_database()


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"



# HELPER FUNCTIONS


def read_clean(filename):
    file_path = DATA_DIR / filename

    with open(file_path, "r", encoding="utf-8-sig") as file:
        lines = file.read().splitlines()

    cleaned_lines = []

    for line in lines:
        if len(line) > 1 and line.startswith('"') and line.endswith('"'):
            line = line[1:-1].replace('""', '"')

        cleaned_lines.append(line)

    return "\n".join(cleaned_lines)


def clean_uploaded_text(content):
    text = content.decode("utf-8-sig")
    cleaned_lines = []

    for line in text.splitlines():
        if len(line) > 1 and line.startswith('"') and line.endswith('"'):
            line = line[1:-1].replace('""', '"')

        cleaned_lines.append(line)

    return "\n".join(cleaned_lines)



# HOME API


@app.get("/")
def home():
    return {
        "message": "Orders Analytics API is Running Successfully!"
    }



# STEP 1: PREVIEW CSV, JSON AND XML DATA


@app.get("/data/preview")
def preview_data():

    try:
        products = pd.read_csv(
            io.StringIO(read_clean("Products.csv"))
        )

        orders_data = json.loads(
            read_clean("Orders.json")
        )

        orders = pd.json_normalize(
            orders_data["orders"],
            "items",
            ["order_id", "order_date"]
        )

        shipments = pd.read_xml(
            DATA_DIR / "Shipment.xml",
            dtype={"order_id": str}
        )

        return {
            "products": {
                "columns": list(products.columns),
                "sample": products.head().to_dict(orient="records")
            },
            "orders": {
                "columns": list(orders.columns),
                "sample": orders.head().to_dict(orient="records")
            },
            "shipments": {
                "columns": list(shipments.columns),
                "sample": shipments.head().to_dict(orient="records")
            }
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))



# STEP 2: ANALYTICS SUMMARY FROM ORIGINAL FILES

@app.get("/analytics/summary")
def analytics_summary():

    try:
        products = pd.read_csv(
            io.StringIO(read_clean("Products.csv")),
            dtype={"ProductID": str}
        )

        orders_data = json.loads(
            read_clean("Orders.json")
        )

        orders = pd.json_normalize(
            orders_data["orders"],
            "items",
            ["order_id", "order_date"]
        )

        shipments = pd.read_xml(
            DATA_DIR / "Shipment.xml",
            dtype={"order_id": str}
        )

        orders["product_id"] = orders["product_id"].astype(str)
        orders["order_id"] = orders["order_id"].astype(str)

        df = orders.merge(
            products,
            left_on="product_id",
            right_on="ProductID",
            how="left"
        )

        df = df.merge(
            shipments,
            on="order_id",
            how="left"
        )

        df["Category"] = df["Category"].fillna("Unknown")
        df["status"] = df["status"].fillna("Unknown")

        df["line_total"] = df["qty"] * df["price"]

        total_orders = int(df["order_id"].nunique())
        total_revenue = float(df["line_total"].sum())

        category_revenue = (
            df.groupby("Category")["line_total"]
            .sum()
            .to_dict()
        )

        delayed_orders = int(
            df.loc[
                df["status"] == "Delayed",
                "order_id"
            ].nunique()
        )

        return {
            "total_orders": total_orders,
            "total_revenue": total_revenue,
            "currency": "USD (assumed)",
            "category_revenue": category_revenue,
            "delayed_orders": delayed_orders
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))



# STEP 3: DATA INGESTION APIs
# Upload Products CSV

@app.post("/ingest/csv")
async def ingest_csv(file: UploadFile = File(...)):

    try:
        content = await file.read()

        products = pd.read_csv(
            io.StringIO(clean_uploaded_text(content)),
            dtype={"ProductID": str}
        )

        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM products")

        for _, row in products.iterrows():

            cursor.execute("""
                INSERT OR REPLACE INTO products
                (ProductID, ProductName, Category)
                VALUES (?, ?, ?)
            """, (
                str(row["ProductID"]),
                row["ProductName"],
                row["Category"]
            ))

        connection.commit()
        connection.close()

        return {
            "message": "Products CSV imported successfully",
            "inserted_rows": len(products)
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Upload Orders JSON

@app.post("/ingest/json")
async def ingest_json(file: UploadFile = File(...)):

    try:
        content = await file.read()

        orders_data = json.loads(
            clean_uploaded_text(content)
        )

        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM orders")

        inserted_rows = 0

        for order in orders_data["orders"]:

            for item in order["items"]:

                cursor.execute("""
                    INSERT INTO orders
                    (order_id, product_id, qty, price, order_date)
                    VALUES (?, ?, ?, ?, ?)
                """, (
                    str(order["order_id"]),
                    str(item["product_id"]),
                    int(item["qty"]),
                    float(item["price"]),
                    order["order_date"]
                ))

                inserted_rows += 1

        connection.commit()
        connection.close()

        return {
            "message": "Orders JSON imported successfully",
            "inserted_rows": inserted_rows
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Upload Shipments XML

@app.post("/ingest/xml")
async def ingest_xml(file: UploadFile = File(...)):

    try:
        content = await file.read()

        shipments = pd.read_xml(
            io.BytesIO(content),
            dtype={"order_id": str}
        )

        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM shipments")

        for _, row in shipments.iterrows():

            cursor.execute("""
                INSERT OR REPLACE INTO shipments
                (shipment_id, order_id, delivery_days, status)
                VALUES (?, ?, ?, ?)
            """, (
                str(row["shipment_id"]),
                str(row["order_id"]),
                int(row["delivery_days"]),
                row["status"]
            ))

        connection.commit()
        connection.close()

        return {
            "message": "Shipments XML imported successfully",
            "inserted_rows": len(shipments)
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))



# STEP 4: ANALYTICS SUMMARY FROM SQLITE DATABASE


@app.get("/analytics/database-summary")
def database_summary():

    connection = get_connection()

    query = """
        SELECT
            o.order_id,
            o.order_date,
            o.qty,
            o.price,
            p.ProductName,
            COALESCE(p.Category, 'Unknown') AS Category,
            COALESCE(s.status, 'Unknown') AS status,
            (o.qty * o.price) AS revenue

        FROM orders o

        LEFT JOIN products p
            ON o.product_id = p.ProductID

        LEFT JOIN shipments s
            ON o.order_id = s.order_id
    """

    try:
        df = pd.read_sql_query(query, connection)

    finally:
        connection.close()

    total_orders = int(df["order_id"].nunique())
    total_revenue = float(df["revenue"].sum())

    category_revenue = (
        df.groupby("Category")["revenue"]
        .sum()
        .to_dict()
    )

    delayed_orders = int(
        df.loc[
            df["status"] == "Delayed",
            "order_id"
        ].nunique()
    )

    return {
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "currency": "USD (assumed)",
        "category_revenue": category_revenue,
        "delayed_orders": delayed_orders
    }



# STEP 5: ANALYTICS WITH FILTERS


@app.get("/analytics/filtered-summary")
def filtered_summary(
    start_date: str = None,
    end_date: str = None,
    category: str = None,
    status: str = None
):

    connection = get_connection()

    query = """
        SELECT
            o.order_id,
            o.order_date,
            o.qty,
            o.price,
            COALESCE(p.Category, 'Unknown') AS Category,
            COALESCE(s.status, 'Unknown') AS status,
            (o.qty * o.price) AS revenue

        FROM orders o

        LEFT JOIN products p
            ON o.product_id = p.ProductID

        LEFT JOIN shipments s
            ON o.order_id = s.order_id

        WHERE 1=1
    """

    params = []

    if start_date:
        query += " AND o.order_date >= ?"
        params.append(start_date)

    if end_date:
        query += " AND o.order_date <= ?"
        params.append(end_date)

    if category:
        query += " AND p.Category = ?"
        params.append(category)

    if status:
        query += " AND s.status = ?"
        params.append(status)

    try:
        df = pd.read_sql_query(
            query,
            connection,
            params=params
        )

    finally:
        connection.close()

    # Revenue by date
    revenue_trend = (
        df.groupby("order_date")["revenue"]
        .sum()
        .reset_index()
        .sort_values("order_date")
        .to_dict(orient="records")
    )

    # Orders by date
    orders_trend = (
        df.groupby("order_date")["order_id"]
        .nunique()
        .reset_index(name="orders")
        .sort_values("order_date")
        .to_dict(orient="records")
    )

    # Revenue by category
    category_revenue = (
        df.groupby("Category")["revenue"]
        .sum()
        .to_dict()
    )

    # Orders by category
    category_orders = (
        df.groupby("Category")["order_id"]
        .nunique()
        .to_dict()
    )

    return {
        "total_orders": int(df["order_id"].nunique()),

        "total_revenue": float(df["revenue"].sum()),

        "delayed_orders": int(
            df.loc[
                df["status"] == "Delayed",
                "order_id"
            ].nunique()
        ),

        "category_revenue": category_revenue,

        "revenue_trend": revenue_trend,

        # New fields for Revenue / Orders Toggle
        "orders_trend": orders_trend,

        "category_orders": category_orders
    }



# STEP 6: ORDERS API WITH PAGINATION


@app.get("/orders")
def get_orders(
    page: int = 1,
    limit: int = 10
):

    if page < 1 or limit < 1:
        raise HTTPException(
            status_code=400,
            detail="Page and limit must be greater than 0"
        )

    connection = get_connection()

    offset = (page - 1) * limit

    query = """
        SELECT
            o.order_id,
            o.order_date,
            o.product_id,
            p.ProductName,
            COALESCE(p.Category, 'Unknown') AS Category,
            o.qty,
            o.price,
            (o.qty * o.price) AS revenue,
            COALESCE(s.status, 'Unknown') AS status

        FROM orders o

        LEFT JOIN products p
            ON o.product_id = p.ProductID

        LEFT JOIN shipments s
            ON o.order_id = s.order_id

        ORDER BY o.order_id

        LIMIT ? OFFSET ?
    """

    try:
        df = pd.read_sql_query(
            query,
            connection,
            params=(limit, offset)
        )

        total_records = connection.execute(
            "SELECT COUNT(*) FROM orders"
        ).fetchone()[0]

    finally:
        connection.close()

    return {
        "page": page,
        "limit": limit,
        "total_records": total_records,
        "total_pages": (total_records + limit - 1) // limit,
        "orders": df.to_dict(orient="records")
    }

@app.get("/currency/usd-to-inr")
async def get_usd_to_inr():

    # Cache valid for 1 hour
    current_time = time.time()

    if (
        currency_cache["rate"] is not None
        and current_time - currency_cache["updated_at"] < 3600
    ):
        return {
            "base": "USD",
            "target": "INR",
            "rate": currency_cache["rate"],
            "date": currency_cache["date"],
            "cached": True
        }

    url = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR"

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(url)
            response.raise_for_status()

            data = response.json()
            rate = data["rates"]["INR"]

            currency_cache["rate"] = rate
            currency_cache["date"] = data["date"]
            currency_cache["updated_at"] = current_time

            return {
                "base": "USD",
                "target": "INR",
                "rate": rate,
                "date": data["date"],
                "cached": False
            }

    except (httpx.HTTPError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Unable to fetch currency exchange rate"
        )