ALTER TABLE products ADD COLUMN sku TEXT;
ALTER TABLE products ADD COLUMN product_type TEXT NOT NULL DEFAULT 'simple';
ALTER TABLE products ADD COLUMN category_id INTEGER;
ALTER TABLE products ADD COLUMN category_name TEXT NOT NULL DEFAULT 'Hair Systems';
ALTER TABLE products ADD COLUMN department TEXT NOT NULL DEFAULT 'men-hair-patches';
ALTER TABLE products ADD COLUMN base_construction TEXT;
ALTER TABLE products ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE products ADD COLUMN publication_status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE products ADD COLUMN availability_status TEXT NOT NULL DEFAULT 'available';
ALTER TABLE products ADD COLUMN inventory_status TEXT NOT NULL DEFAULT 'in_stock';
ALTER TABLE products ADD COLUMN average_rating REAL NOT NULL DEFAULT 0.0;
ALTER TABLE products ADD COLUMN review_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN seo_metadata_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN updated_at DATETIME;

CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY,
  parent_id INTEGER NOT NULL,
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

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT UNIQUE NOT NULL,
  product_id INTEGER,
  variant_id INTEGER,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 2,
  allow_backorder INTEGER NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  action TEXT NOT NULL,
  target_sku TEXT,
  status TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  error_message TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
