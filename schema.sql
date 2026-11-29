-- Cloudflare D1 Database Schema for Shamim Hair Wig Expert
-- 4 lean tables storing JSON attributes/images without bloated joins

DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  base_type TEXT NOT NULL CHECK(base_type IN ('Lace', 'Skin', 'Monofilament', 'Wig', 'Accessory')),
  price_inr INTEGER NOT NULL,
  sale_price_inr INTEGER,
  short_description TEXT,
  description_html TEXT,
  attributes_json TEXT NOT NULL DEFAULT '{}',
  images_json TEXT NOT NULL DEFAULT '[]',
  in_stock INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_base_type ON products(base_type);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_in_stock ON products(in_stock);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  shipping_address_json TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal_inr INTEGER NOT NULL,
  discount_inr INTEGER NOT NULL DEFAULT 0,
  total_inr INTEGER NOT NULL,
  coupon_code TEXT,
  payment_method TEXT NOT NULL DEFAULT 'MANUAL_UPI',
  payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT' CHECK(payment_status IN ('AWAITING_PAYMENT', 'PAID', 'CANCELLED')),
  gateway_order_id TEXT,
  fulfillment_status TEXT NOT NULL DEFAULT 'NEW' CHECK(fulfillment_status IN ('NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED')),
  courier_name TEXT,
  awb_number TEXT,
  invoice_token TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_phone ON orders(phone);
CREATE INDEX idx_orders_created_at ON orders(created_at);

CREATE TABLE coupons (
  code TEXT PRIMARY KEY,
  discount_type TEXT NOT NULL CHECK(discount_type IN ('FLAT', 'PERCENT')),
  discount_value INTEGER NOT NULL,
  min_cart_inr INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE INDEX idx_reviews_product_id ON reviews(product_id);
