-- 1. SKUs Table
CREATE TABLE IF NOT EXISTS public.skus (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    image_url TEXT,
    listed_inventory INTEGER DEFAULT 0,
    replenish_inventory INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Mercado Libre Orders Table
CREATE TABLE IF NOT EXISTS public.mercado_libre_data (
    id BIGINT PRIMARY KEY,
    sku TEXT,
    status TEXT,
    quantity INTEGER DEFAULT 1,
    sale_price NUMERIC,
    currency TEXT,
    order_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SKU Visits Table
CREATE TABLE IF NOT EXISTS public.sku_visits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sku TEXT NOT NULL,
    visit_date DATE NOT NULL,
    visits INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(sku, visit_date)
);

-- 4. SKU Ads Table
CREATE TABLE IF NOT EXISTS public.sku_ads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sku TEXT NOT NULL,
    ad_date DATE NOT NULL,
    ad_orders INTEGER DEFAULT 0,
    spend NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(sku, ad_date)
);

-- 5. Operations Log Table
CREATE TABLE IF NOT EXISTS public.operations (
    id BIGINT PRIMARY KEY,
    date DATE NOT NULL,
    sku TEXT NOT NULL,
    category TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Enable RLS (Row Level Security) - Optional: Disable for development simplicity
ALTER TABLE public.skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mercado_libre_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sku_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sku_ads ENABLE ROW LEVEL SECURITY;

-- Create Policies (Allow all for anon key - adjust for production later)
CREATE POLICY "Public Access" ON public.skus FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Access" ON public.mercado_libre_data FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Access" ON public.sku_visits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Access" ON public.sku_ads FOR ALL USING (true) WITH CHECK (true);
