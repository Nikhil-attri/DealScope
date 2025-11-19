-- ==========================================
-- DealScope SAFE MIGRATION SCHEMA
-- Works even if tables already exist
-- ==========================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

------------------------------------------------
-- PRODUCTS (Add missing columns safely)
------------------------------------------------

-- Create table if missing
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  image_url TEXT,
  specifications JSONB DEFAULT '{}'::jsonb,
  asin TEXT,
  upc_ean TEXT,
  isbn TEXT,
  model_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure all columns exist
ALTER TABLE products ADD COLUMN IF NOT EXISTS asin TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS upc_ean TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS isbn TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS model_number TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS specifications JSONB DEFAULT '{}'::jsonb;

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_products ON products;

CREATE TRIGGER trg_update_products
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION update_updated_at();


------------------------------------------------
-- PRICES TABLE
------------------------------------------------

CREATE TABLE IF NOT EXISTS prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  vendor_name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  rating DECIMAL(3,2),
  shipping_cost DECIMAL(10,2),
  delivery_days INTEGER,
  product_url TEXT NOT NULL,
  scraped_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add constraints safely
ALTER TABLE prices
  ALTER COLUMN rating SET DEFAULT 0;

ALTER TABLE prices
  ALTER COLUMN shipping_cost SET DEFAULT 0;

ALTER TABLE prices
  ALTER COLUMN delivery_days SET DEFAULT 0;

-- Add UNIQUE constraint if not exists
DO $$
BEGIN
  ALTER TABLE prices
  ADD CONSTRAINT unique_price_entry UNIQUE (product_id, vendor_name, scraped_at);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;


------------------------------------------------
-- SAVED PRODUCTS
------------------------------------------------

CREATE TABLE IF NOT EXISTS saved_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add Unique Constraint
DO $$
BEGIN
  ALTER TABLE saved_products
  ADD CONSTRAINT saved_unique UNIQUE (user_id, product_id);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;


------------------------------------------------
-- PRICE ALERTS
------------------------------------------------

CREATE TABLE IF NOT EXISTS price_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  target_price DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


------------------------------------------------
-- SEARCH HISTORY
------------------------------------------------

CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  search_query TEXT NOT NULL,
  searched_at TIMESTAMPTZ DEFAULT NOW()
);


------------------------------------------------
-- PRICE PREDICTIONS
------------------------------------------------

CREATE TABLE IF NOT EXISTS price_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  predicted_price DECIMAL(10,2) NOT NULL,
  prediction_date DATE NOT NULL,
  confidence_score DECIMAL(5,4) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add unique constraint safely
DO $$
BEGIN
  ALTER TABLE price_predictions
  ADD CONSTRAINT unique_prediction_day UNIQUE (product_id, prediction_date);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;


------------------------------------------------
-- INDEXES (ALL SAFE)
------------------------------------------------

-- Prices
CREATE INDEX IF NOT EXISTS idx_prices_product_id ON prices(product_id);
CREATE INDEX IF NOT EXISTS idx_prices_scraped_at ON prices(scraped_at);
CREATE INDEX IF NOT EXISTS idx_prices_prod_scraped ON prices(product_id, scraped_at DESC);

-- Saved Products
CREATE INDEX IF NOT EXISTS idx_saved_products_user_id ON saved_products(user_id);

-- Alerts
CREATE INDEX IF NOT EXISTS idx_price_alerts_user_id ON price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_price_alerts_product_id ON price_alerts(product_id);

-- Search History
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(user_id);

CREATE INDEX IF NOT EXISTS idx_search_query_fts
ON search_history USING GIN (to_tsvector('english', search_query));

-- Predictions
CREATE INDEX IF NOT EXISTS idx_price_predictions_product_id
ON price_predictions(product_id);

-- Product identifiers
CREATE INDEX IF NOT EXISTS idx_products_asin ON products(asin);
CREATE INDEX IF NOT EXISTS idx_products_upc ON products(upc_ean);
CREATE INDEX IF NOT EXISTS idx_products_isbn ON products(isbn);

