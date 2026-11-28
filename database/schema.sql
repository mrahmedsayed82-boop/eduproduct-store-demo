PRAGMA foreign_keys = ON;
CREATE TABLE categories (id TEXT PRIMARY KEY,name_ar TEXT NOT NULL,name_en TEXT NOT NULL,display_order INTEGER NOT NULL);
CREATE TABLE products (
  id TEXT PRIMARY KEY,category_id TEXT NOT NULL REFERENCES categories(id),title_ar TEXT NOT NULL,title_en TEXT NOT NULL,
  price_aed NUMERIC NOT NULL,availability TEXT NOT NULL CHECK(availability='ready'),cover_url TEXT NOT NULL,preview_url TEXT NOT NULL,
  rating NUMERIC,sales_count INTEGER,display_order INTEGER NOT NULL
);
-- PII-free demo tables; the static site never writes to SQLite.
CREATE TABLE customers (id INTEGER PRIMARY KEY,local_reference TEXT);
CREATE TABLE orders (id TEXT PRIMARY KEY,status TEXT NOT NULL CHECK(status='test_only'),total_aed NUMERIC NOT NULL);
CREATE TABLE order_items (id INTEGER PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),product_id TEXT NOT NULL REFERENCES products(id));
CREATE INDEX idx_products_category ON products(category_id);
