-- ============================================================================
-- COMMERCE CONTROL CENTRE: Comprehensive Relational Schema
-- Single Source of Truth for Products, Variations, Attributes, Categories,
-- Images, Inventory, Availability, and Multi-channel Audit Logging
-- Compatible with Cloudflare D1 (SQLite) and PostgreSQL (Hyperdrive)
-- ============================================================================

-- 1. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  category_id TEXT UNIQUE NOT NULL, -- e.g. CAT01, CAT02 or slug-based ID
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  parent_name TEXT,
  department TEXT NOT NULL CHECK(department IN ('men-hair-patches', 'women-hair', 'accessories')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_dept ON categories(department);

-- 2. ATTRIBUTE DEFINITIONS TABLE
CREATE TABLE IF NOT EXISTS attributes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attribute_id TEXT UNIQUE NOT NULL, -- e.g. ATTR_COLOR, ATTR_SIZE
  name TEXT NOT NULL,                -- e.g. Color, Size, Base Type
  slug TEXT UNIQUE NOT NULL,        -- e.g. color, size, base-type
  data_type TEXT NOT NULL DEFAULT 'text' CHECK(data_type IN ('text', 'number', 'select', 'multiselect')),
  applicable_department TEXT NOT NULL DEFAULT 'all', -- 'all', 'men-hair-patches', 'women-hair', 'accessories'
  is_filterable INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_attributes_slug ON attributes(slug);

-- 3. ATTRIBUTE PREDEFINED VALUES (Allowed terms per attribute)
CREATE TABLE IF NOT EXISTS attribute_values (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attribute_id INTEGER NOT NULL REFERENCES attributes(id) ON DELETE CASCADE,
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(attribute_id, value)
);

CREATE INDEX IF NOT EXISTS idx_attr_values_attr ON attribute_values(attribute_id);

-- 4. PRODUCTS (Parent Products)
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  product_type TEXT NOT NULL DEFAULT 'simple' CHECK(product_type IN ('simple', 'variable', 'grouped')),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL,
  department TEXT NOT NULL CHECK(department IN ('men-hair-patches', 'women-hair', 'accessories')),
  base_type TEXT NOT NULL DEFAULT 'Lace' CHECK(base_type IN ('Lace', 'Skin', 'Monofilament', 'Wig', 'Accessory')),
  base_construction TEXT,
  price_inr INTEGER NOT NULL,
  sale_price_inr INTEGER,
  currency TEXT NOT NULL DEFAULT 'INR',
  short_description TEXT,
  description_html TEXT,
  
  -- Tri-State Lifecycle Dimensions
  publication_status TEXT NOT NULL DEFAULT 'published' CHECK(publication_status IN ('draft', 'published', 'archived')),
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK(availability_status IN ('available', 'unavailable', 'enquiry_only')),
  inventory_status TEXT NOT NULL DEFAULT 'in_stock' CHECK(inventory_status IN ('in_stock', 'low_stock', 'out_of_stock')),
  
  in_stock INTEGER NOT NULL DEFAULT 1, -- Backward compatibility flag for storefront
  is_featured INTEGER NOT NULL DEFAULT 0,
  average_rating REAL NOT NULL DEFAULT 0.0,
  review_count INTEGER NOT NULL DEFAULT 0,
  
  -- Fast JSON caches for instant storefront rendering without N+1 query overhead
  attributes_json TEXT NOT NULL DEFAULT '{}',
  images_json TEXT NOT NULL DEFAULT '[]',
  seo_metadata_json TEXT NOT NULL DEFAULT '{}',
  
  version INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_cat_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_pub_status ON products(publication_status);
CREATE INDEX IF NOT EXISTS idx_products_avail_status ON products(availability_status);
CREATE INDEX IF NOT EXISTS idx_products_inv_status ON products(inventory_status);

-- 5. PRODUCT VARIANTS (Purchasable variations)
CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY,
  parent_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  parent_sku TEXT NOT NULL,
  variant_sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  price_inr INTEGER NOT NULL,
  sale_price_inr INTEGER,
  size TEXT,
  color TEXT,
  hair_length TEXT,
  density TEXT,
  attributes_json TEXT NOT NULL DEFAULT '{}',
  stock_quantity INTEGER NOT NULL DEFAULT 10,
  is_available INTEGER NOT NULL DEFAULT 1,
  image_url TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_variants_parent ON product_variants(parent_id);
CREATE INDEX IF NOT EXISTS idx_variants_parent_sku ON product_variants(parent_sku);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(variant_sku);

-- 6. PRODUCT ATTRIBUTE VALUES (Pivot table for normalized relational querying & filtering)
CREATE TABLE IF NOT EXISTS product_attribute_values (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  attribute_id INTEGER NOT NULL REFERENCES attributes(id) ON DELETE CASCADE,
  value TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id, attribute_id, value)
);

CREATE INDEX IF NOT EXISTS idx_prod_attr_val_prod ON product_attribute_values(product_id);
CREATE INDEX IF NOT EXISTS idx_prod_attr_val_attr ON product_attribute_values(attribute_id, value);

-- 7. PRODUCT IMAGES
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_sku TEXT NOT NULL,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prod_images_prod ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_prod_images_sku ON product_images(product_sku);

-- 8. INVENTORY
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT UNIQUE NOT NULL,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES product_variants(id) ON DELETE CASCADE,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 2,
  allow_backorder INTEGER NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);

-- 9. PRODUCT STATUS HISTORY
CREATE TABLE IF NOT EXISTS product_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  field_changed TEXT NOT NULL, -- 'availability', 'price', 'publication', 'stock'
  old_value TEXT,
  new_value TEXT,
  changed_by TEXT NOT NULL,    -- 'google_sheets', 'telegram', 'system'
  changed_by_user TEXT,        -- Telegram user ID or editor email
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_status_hist_prod ON product_status_history(product_id);

-- 10. SYNC & AUDIT LOGS
CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL CHECK(source IN ('google_sheets', 'telegram', 'migration', 'api')),
  action TEXT NOT NULL,
  target_sku TEXT,
  status TEXT NOT NULL CHECK(status IN ('SUCCESS', 'FAILED', 'WARNING')),
  details_json TEXT NOT NULL DEFAULT '{}',
  error_message TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_created ON sync_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_sync_logs_source ON sync_logs(source);
CREATE INDEX IF NOT EXISTS idx_sync_logs_sku ON sync_logs(target_sku);

-- 11. ADMIN AUDIT LOGS
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  actor_id TEXT,
  channel TEXT NOT NULL CHECK(channel IN ('telegram', 'google_sheets', 'api')),
  command_or_action TEXT NOT NULL,
  payload_json TEXT,
  response_status TEXT NOT NULL,
  ip_address TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON admin_audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs(created_at);

-- 12. STOREFRONT ORDERS, COUPONS & REVIEWS (Preserved)
CREATE TABLE IF NOT EXISTS orders (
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

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  discount_type TEXT NOT NULL CHECK(discount_type IN ('FLAT', 'PERCENT')),
  discount_value INTEGER NOT NULL,
  min_cart_inr INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
