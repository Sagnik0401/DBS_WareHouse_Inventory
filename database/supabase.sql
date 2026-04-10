-- ============================================================
-- SUPABASE POSTGRESQL SCHEMA
-- Generated from Mermaid ER Diagram
-- ============================================================

-- Enable UUID extension (optional, using serial/int PKs as per ERD)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- DEPARTMENT
-- ============================================================
CREATE TABLE department (
    department_id SERIAL PRIMARY KEY,
    department_name TEXT NOT NULL
);

-- ============================================================
-- USER
-- ============================================================
CREATE TABLE "user" (
    user_id       SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password      TEXT NOT NULL,
    role          TEXT NOT NULL,
    department_id INTEGER REFERENCES department(department_id) ON DELETE SET NULL,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================
-- COMPANY
-- ============================================================
CREATE TABLE company (
    company_id   SERIAL PRIMARY KEY,
    company_name TEXT NOT NULL
);

-- ============================================================
-- SUPPLIER
-- ============================================================
CREATE TABLE supplier (
    supplier_id   SERIAL PRIMARY KEY,
    supplier_name TEXT NOT NULL,
    company_id    INTEGER REFERENCES company(company_id) ON DELETE SET NULL,
    rating        NUMERIC(3, 2)
);

-- ============================================================
-- CATEGORY
-- ============================================================
CREATE TABLE category (
    category_id   SERIAL PRIMARY KEY,
    category_name TEXT NOT NULL
);

-- ============================================================
-- PRODUCT
-- ============================================================
CREATE TABLE product (
    product_id       SERIAL PRIMARY KEY,
    name             TEXT NOT NULL,
    barcode          TEXT UNIQUE,
    category_id      INTEGER REFERENCES category(category_id) ON DELETE SET NULL,
    units_per_package INTEGER,
    unit_price       NUMERIC(10, 2) NOT NULL
);

-- ============================================================
-- INVENTORY
-- (1-to-1 with PRODUCT)
-- ============================================================
CREATE TABLE inventory (
    product_id INTEGER PRIMARY KEY REFERENCES product(product_id) ON DELETE CASCADE,
    quantity   INTEGER NOT NULL DEFAULT 0
);

-- ============================================================
-- CUSTOMER
-- ============================================================
CREATE TABLE customer (
    customer_id SERIAL PRIMARY KEY,
    name        TEXT NOT NULL
);

-- ============================================================
-- PURCHASE
-- ============================================================
CREATE TABLE purchase (
    purchase_id   SERIAL PRIMARY KEY,
    supplier_id   INTEGER NOT NULL REFERENCES supplier(supplier_id) ON DELETE RESTRICT,
    user_id       INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- ============================================================
-- PURCHASE_ITEM
-- (Composite PK: purchase_id + product_id)
-- ============================================================
CREATE TABLE purchase_item (
    purchase_id INTEGER NOT NULL REFERENCES purchase(purchase_id) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (purchase_id, product_id)
);

-- ============================================================
-- SALE
-- (packed_by, delivered_by are also FKs to USER)
-- ============================================================
CREATE TABLE sale (
    sale_id           SERIAL PRIMARY KEY,
    customer_id       INTEGER REFERENCES customer(customer_id) ON DELETE SET NULL,
    user_id           INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT,
    packed_by         INTEGER REFERENCES "user"(user_id) ON DELETE SET NULL,
    delivered_by      INTEGER REFERENCES "user"(user_id) ON DELETE SET NULL,
    delivery_location TEXT,
    delivery_type     TEXT,
    sale_date         DATE NOT NULL DEFAULT CURRENT_DATE
);

-- ============================================================
-- SALE_ITEM
-- (Composite PK: sale_id + product_id)
-- ============================================================
CREATE TABLE sale_item (
    sale_id    INTEGER NOT NULL REFERENCES sale(sale_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT,
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (sale_id, product_id)
);

-- ============================================================
-- COMPLAINT
-- ============================================================
CREATE TABLE complaint (
    complaint_id      SERIAL PRIMARY KEY,
    purchase_id       INTEGER REFERENCES purchase(purchase_id) ON DELETE SET NULL,
    supplier_id       INTEGER REFERENCES supplier(supplier_id) ON DELETE SET NULL,
    product_id        INTEGER REFERENCES product(product_id) ON DELETE SET NULL,
    reported_by       INTEGER REFERENCES "user"(user_id) ON DELETE SET NULL,
    damaged_quantity  INTEGER,
    description       TEXT,
    status            TEXT NOT NULL DEFAULT 'open',
    complaint_date    DATE NOT NULL DEFAULT CURRENT_DATE
);

-- ============================================================
-- CONTACT
-- (Polymorphic: belongs to user OR supplier OR customer)
-- ============================================================
CREATE TABLE contact (
    contact_id   SERIAL PRIMARY KEY,
    phone_number TEXT NOT NULL,
    user_id      INTEGER REFERENCES "user"(user_id) ON DELETE CASCADE,
    supplier_id  INTEGER REFERENCES supplier(supplier_id) ON DELETE CASCADE,
    customer_id  INTEGER REFERENCES customer(customer_id) ON DELETE CASCADE,
    -- Ensure contact belongs to exactly one entity
    CONSTRAINT contact_belongs_to_one CHECK (
        (user_id IS NOT NULL)::INT +
        (supplier_id IS NOT NULL)::INT +
        (customer_id IS NOT NULL)::INT = 1
    )
);

-- ============================================================
-- INDEXES (for FK columns commonly used in JOINs/filters)
-- ============================================================
CREATE INDEX idx_user_department      ON "user"(department_id);
CREATE INDEX idx_supplier_company     ON supplier(company_id);
CREATE INDEX idx_product_category     ON product(category_id);
CREATE INDEX idx_purchase_supplier    ON purchase(supplier_id);
CREATE INDEX idx_purchase_user        ON purchase(user_id);
CREATE INDEX idx_purchase_item_prod   ON purchase_item(product_id);
CREATE INDEX idx_sale_customer        ON sale(customer_id);
CREATE INDEX idx_sale_user            ON sale(user_id);
CREATE INDEX idx_sale_packed_by       ON sale(packed_by);
CREATE INDEX idx_sale_delivered_by    ON sale(delivered_by);
CREATE INDEX idx_sale_item_product    ON sale_item(product_id);
CREATE INDEX idx_complaint_purchase   ON complaint(purchase_id);
CREATE INDEX idx_complaint_supplier   ON complaint(supplier_id);
CREATE INDEX idx_complaint_product    ON complaint(product_id);
CREATE INDEX idx_complaint_reported   ON complaint(reported_by);
CREATE INDEX idx_contact_user         ON contact(user_id);
CREATE INDEX idx_contact_supplier     ON contact(supplier_id);
CREATE INDEX idx_contact_customer     ON contact(customer_id);

-- ============================================================
-- ROW LEVEL SECURITY (Supabase recommended)
-- Uncomment and customize per your auth requirements
-- ============================================================
-- ALTER TABLE "user"     ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE department ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE product    ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE sale       ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE purchase   ENABLE ROW LEVEL SECURITY;
-- ... (add for all tables as needed)

-- Enforce role values on user table
ALTER TABLE "user"
  ADD CONSTRAINT user_role_check
  CHECK (role IN ('ADMIN', 'STAFF'));

-- Enforce delivery_type values on sale table
-- Customer type varies per transaction (stored on sale, not customer)
ALTER TABLE sale
  ADD CONSTRAINT sale_delivery_type_check
  CHECK (delivery_type IN ('RETAIL', 'WHOLESALE', 'INTERNAL'));

-- Enforce complaint status values
ALTER TABLE complaint
  ADD CONSTRAINT complaint_status_check
  CHECK (status IN ('open', 'resolved', 'pending'));

-- Seed departments (run once)
INSERT INTO department (department_name) VALUES
  ('ADMINISTRATION'),
  ('INVENTORY'),
  ('PACKING'),
  ('DELIVERY')
ON CONFLICT DO NOTHING;