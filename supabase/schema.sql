-- Supabase Schema for MILYFLY Dashboard

-- 1. SKUs Table
CREATE TABLE IF NOT EXISTS skus (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT UNIQUE NOT NULL,
    product_name TEXT,
    image_url TEXT,
    cost_rmb DECIMAL(10, 2),
    price_mxn DECIMAL(10, 2),
    inventory INTEGER DEFAULT 0,
    replenish_inventory INTEGER DEFAULT 0,
    listed_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Sales Data (Mercado Libre)
CREATE TABLE IF NOT EXISTS sales_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT REFERENCES skus(sku) ON DELETE CASCADE,
    date DATE NOT NULL,
    type TEXT CHECK (type IN ('valid', 'cancel', 'refund')),
    units INTEGER DEFAULT 1,
    amount_local DECIMAL(15, 2),
    loss_usd DECIMAL(10, 2) DEFAULT 0,
    raw_data JSONB, -- Store full record for flexibility
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. SKU Visits
CREATE TABLE IF NOT EXISTS sku_visits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT REFERENCES skus(sku) ON DELETE CASCADE,
    date DATE NOT NULL,
    unique_visits INTEGER DEFAULT 0,
    UNIQUE(sku, date)
);

-- 4. SKU Ads
CREATE TABLE IF NOT EXISTS sku_ads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT REFERENCES skus(sku) ON DELETE CASCADE,
    date DATE NOT NULL,
    ad_orders INTEGER DEFAULT 0,
    ad_spend DECIMAL(10, 2) DEFAULT 0,
    UNIQUE(sku, date)
);

-- 5. Operations Log
CREATE TABLE IF NOT EXISTS operations_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku TEXT REFERENCES skus(sku) ON DELETE CASCADE,
    date DATE NOT NULL,
    timestamp TEXT,
    category TEXT,
    action TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
-- For this simple setup, we'll allow public access if the anon key is used, 
-- but in production, you should bind this to Auth.
ALTER TABLE skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE sku_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE sku_ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE operations_log ENABLE ROW LEVEL SECURITY;

-- Creating public policies (Open for development, restrict for production)
CREATE POLICY "Allow public read" ON skus FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON skus FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON skus FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON skus FOR DELETE USING (true);

-- Repeat for other tables...
CREATE POLICY "Allow public all" ON sales_data FOR ALL USING (true);
CREATE POLICY "Allow public all" ON sku_visits FOR ALL USING (true);
CREATE POLICY "Allow public all" ON sku_ads FOR ALL USING (true);
CREATE POLICY "Allow public all" ON operations_log FOR ALL USING (true);
